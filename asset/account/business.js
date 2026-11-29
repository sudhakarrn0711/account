let businessName = "";


/* =========================================================
   BUSINESS CACHE
   =========================================================

   Purpose:

   1. Show the last successful business list immediately.
   2. Refresh from server silently.
   3. Never blank the dropdown during a temporary API issue.
   ========================================================= */

const BUSINESS_CACHE_KEY =
  "account_business_list_v1";


let businessLoadPromise =
  null;


/*
 * Read cached RAW business rows.
 *
 * We cache the raw array because formatBusinesses()
 * already knows how to convert it into objects.
 */

function getCachedBusinesses() {

  try {

    const raw =
      localStorage.getItem(
        BUSINESS_CACHE_KEY
      );


    if (!raw) {
      return null;
    }


    const parsed =
      JSON.parse(raw);


    if (
      !Array.isArray(parsed) ||
      parsed.length < 2
    ) {

      return null;

    }


    return parsed;

  }

  catch (error) {

    console.warn(
      "[BUSINESS CACHE] Unable to read cache:",
      error
    );


    return null;

  }

}


/*
 * Save only successful business responses.
 */

function saveBusinessesToCache(
  data
) {

  if (
    !Array.isArray(data) ||
    data.length < 1
  ) {

    return;

  }


  try {

    localStorage.setItem(
      BUSINESS_CACHE_KEY,
      JSON.stringify(data)
    );

  }

  catch (error) {

    console.warn(
      "[BUSINESS CACHE] Unable to save cache:",
      error
    );

  }

}


/*
 * Render business data without making an API request.
 *
 * Used for BOTH:
 * - instant cached render
 * - fresh server render
 */

function getLoggedInBusinessAccess() {

  const raw =
    sessionStorage.getItem(
      "business_access"
    );

  if (!raw) {
    return ["*"];
  }

  let values = [];

  try {

    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) {
      values = parsed.map(String);
    }

  }
  catch (error) {
    // Normal Config value is comma-separated text.
  }

  if (!values.length) {

    values = String(raw)
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

  }

  return values.length
    ? values
    : ["*"];
}


function filterBusinessesForLoggedInUser(data) {

  if (
    !Array.isArray(data) ||
    data.length === 0
  ) {
    return data;
  }

  const allowed =
    getLoggedInBusinessAccess();

  if (allowed.includes("*")) {
    return data;
  }

  const allowedIds =
    new Set(
      allowed.map(String)
    );

  return [
    data[0],
    ...data
      .slice(1)
      .filter(row =>
        allowedIds.has(
          String(row?.[0] ?? "")
        )
      )
  ];
}


function renderBusinesses(
  data
) {

  if (
    !Array.isArray(data) ||
    data.length < 1
  ) {

    return false;

  }


  data =
    filterBusinessesForLoggedInUser(
      data
    );


  if (
    !Array.isArray(data) ||
    data.length < 2
  ) {

    window.businesses = [];

    const select =
      document.getElementById(
        "businessSelect"
      );

    if (select) {
      select.innerHTML =
        '<option value="">No permitted businesses</option>';
      select.value = "";
    }

    currentBusiness = "";
    selectedCustomer = null;
    localStorage.removeItem("business");
    document.getElementById("rightPanel")?.replaceChildren();

    return false;
  }


  const formatted =
    formatBusinesses(data);


  if (
    !Array.isArray(formatted) ||
    formatted.length === 0
  ) {

    return false;

  }


  window.businesses =
    formatted;


  const select =
    document.getElementById(
      "businessSelect"
    );


  /*
   * Work out which business should be selected.
   */

  const storedBusiness =
    localStorage.getItem(
      "business"
    );


  const availableIds =
    data
      .slice(1)
      .map(
        function (row) {

          return String(
            row[0]
          );

        }
      );


  let wantedBusiness =
    String(
      currentBusiness ||
      storedBusiness ||
      ""
    );


  /*
   * Stored business may have been deleted.
   * Fall back to first available business.
   */

  if (
    !wantedBusiness ||
    !availableIds.includes(
      wantedBusiness
    )
  ) {

    wantedBusiness =
      String(
        data[1][0]
      );

  }


  currentBusiness =
    wantedBusiness;


  localStorage.setItem(
    "business",
    currentBusiness
  );


  /*
   * Render dropdown.
   */

  if (select) {

    const newHtml =
      data
        .slice(1)
        .map(
          function (business) {

            const id =
              String(
                business[0] ?? ""
              );

            const name =
              String(
                business[1] ?? ""
              );


            return (
              `<option value="${id}">` +
              `${name}` +
              `</option>`
            );

          }
        )
        .join("");


    /*
     * Don't rewrite DOM when nothing changed.
     *
     * This avoids unnecessary visual repaint.
     */

    if (
      select.innerHTML !==
      newHtml
    ) {

      select.innerHTML =
        newHtml;

    }


    select.value =
      currentBusiness;


    select.onchange =
      async function () {

        const id =
          String(
            select.value ||
            ""
          );


        if (!id) {
          return;
        }


        await selectBusiness(
          id
        );

      };

  }


  /*
   * Set global business name.
   */

  const selected =
    formatted.find(
      function (business) {

        return String(
          business.id
        ) ===
        String(
          currentBusiness
        );

      }
    );


  businessName =
    selected
      ? selected.name
      : "My Business";


  /*
   * Business manager/sidebar list.
   */

  const list =
    document.getElementById(
      "businessList"
    );


  if (list) {

    const listHtml =
      formatted
        .map(
          function (b) {

            const isActive =
              String(b.id) ===
              String(currentBusiness);


            return `

              <div
                class="
                  bg-gray-800
                  p-3
                  rounded-xl
                  flex
                  justify-between
                  items-center
                  ${isActive
                    ? "ring-2 ring-green-500"
                    : ""}
                "
              >

                <div
                  onclick="selectBusiness('${b.id}')"
                  class="cursor-pointer"
                >

                  <div
                    class="
                      text-white
                      text-sm
                      font-semibold
                    "
                  >
                    ${b.name || ""}
                  </div>


                  <div
                    class="
                      text-xs
                      text-gray-400
                    "
                  >
                    ${b.business_phone || ""}
                  </div>

                </div>


                <div
                  class="flex gap-2"
                >

                  <button
                    onclick='openBusinessModal(${JSON.stringify(b).replace(/'/g, "&apos;")})'
                    class="
                      bg-blue-600
                      hover:bg-blue-700
                      text-white
                      px-2
                      py-1
                      rounded
                      text-xs
                    "
                  >
                    ✏️
                  </button>


                  <button
                    onclick='openDeleteModal(${JSON.stringify(b.id)})'
                    class="
                      bg-red-600
                      hover:bg-red-700
                      text-white
                      px-2
                      py-1
                      rounded
                      text-xs
                    "
                  >
                    🗑
                  </button>

                </div>

              </div>

            `;

          }
        )
        .join("");


    /*
     * Again, don't repaint when identical.
     */

    if (
      list.innerHTML !==
      listHtml
    ) {

      list.innerHTML =
        listHtml;

    }

  }


  return true;

}



async function loadBusinesses() {

  /*
   * =========================================
   * STAGE 1
   * INSTANT CACHED UI
   * =========================================
   */

  const cachedData =
    getCachedBusinesses();


  let cacheRendered =
    false;


  if (cachedData) {

    cacheRendered =
      renderBusinesses(
        cachedData
      );


    if (cacheRendered) {

      console.log(
        "⚡ Businesses loaded from local cache"
      );

    }

  }


  /*
   * =========================================
   * STAGE 2
   * PREVENT DUPLICATE SERVER REQUESTS
   * =========================================
   */

  if (businessLoadPromise) {

    return businessLoadPromise;

  }


  businessLoadPromise =
    (async function () {

      try {

        /*
         * No Tiny Loader here.
         *
         * If cache exists, the user already sees
         * the business dropdown.
         */

        const data =
          await apiGet(
            "getBusinesses"
          );


        console.log(
          "BUSINESSES RAW:",
          data
        );


        /*
         * API failure:
         *
         * Keep cached business data if available.
         */

        if (
          !data ||
          data.error ||
          !Array.isArray(data) ||
          data.length < 1
        ) {

          console.error(
            "❌ Business refresh failed:",
            data
          );


          /*
           * Only warn the user when we have
           * absolutely no cached businesses.
           */

          if (
            !cacheRendered &&
            typeof showToast ===
              "function"
          ) {

            showToast(
              data?.message ||
              "Unable to load businesses.",
              "error"
            );

          }


          return (
            window.businesses ||
            []
          );

        }


        /*
         * =========================================
         * STAGE 3
         * SAVE FRESH SERVER DATA
         * =========================================
         */

        saveBusinessesToCache(
          data
        );


        /*
         * =========================================
         * STAGE 4
         * UPDATE UI ONLY WHEN SERVER DATA CHANGED
         * =========================================
         */

        const cachedSignature =
          cachedData
            ? JSON.stringify(
                cachedData
              )
            : "";


        const serverSignature =
          JSON.stringify(
            data
          );


        if (
          !cacheRendered ||
          cachedSignature !==
            serverSignature
        ) {

          renderBusinesses(
            data
          );


          console.log(
            "🔄 Business cache refreshed"
          );

        }

        else {

          console.log(
            "✅ Business cache already current"
          );

        }


        /*
         * =========================================
         * CUSTOMER LOAD
         * =========================================
         *
         * Do this only after currentBusiness
         * has been established.
         */

        if (
          typeof openCustomers ===
          "function"
        ) {

          await openCustomers();

        }


        /*
         * =========================================
         * WHATSAPP INITIAL STATUS
         * =========================================
         */

        if (
          typeof checkInitialWhatsAppStatus ===
          "function"
        ) {

          Promise
            .resolve(
              checkInitialWhatsAppStatus()
            )
            .catch(
              function (error) {

                console.error(
                  "[INITIAL WHATSAPP]",
                  error
                );

              }
            );

        }


        /*
         * =========================================
         * TRANSACTION RULES
         * =========================================
         */

        if (
          typeof loadTxnRules ===
          "function"
        ) {

          Promise
            .resolve(
              loadTxnRules()
            )
            .catch(
              function (error) {

                console.error(
                  "[TXN RULES]",
                  error
                );

              }
            );

        }


        return (
          window.businesses ||
          []
        );

      }

      catch (error) {

        console.error(
          "[BUSINESS LOAD]",
          error
        );


        /*
         * Cached dropdown stays visible.
         */

        if (
          !cacheRendered &&
          typeof showToast ===
            "function"
        ) {

          showToast(
            "Unable to refresh businesses.",
            "error"
          );

        }


        return (
          window.businesses ||
          []
        );

      }

      finally {

        businessLoadPromise =
          null;

      }

    })();


  return businessLoadPromise;

}

function openBusinessManager() {
  const modal = document.getElementById("businessModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="rs-r64-manager rs-r4-business-dialog" role="dialog" aria-modal="true" aria-labelledby="rsR64ManagerTitle">
      <header class="rs-r64-manager-head">
        <span class="rs-r64-head-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 21h18M5 21V5l8-2v18M13 10l6 2v9M8 8v2m0 3v2m0 3v1"/></svg></span>
        <div><h3 id="rsR64ManagerTitle">Manage Businesses</h3><p>Manage your business workspaces</p></div>
        <button type="button" onclick="closeBusinessModal()" aria-label="Close manage businesses" class="rs-r64-close">×</button>
      </header>
      <div id="businessManagerList" class="rs-r64-manager-grid"></div>
    </div>`;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  renderBusinessManagerList();
}

function renderBusinessManagerList() {
  const container = document.getElementById("businessManagerList");
  if (!container) return;
  const businesses = Array.isArray(window.businesses) ? window.businesses : [];
  if (!businesses.length) {
    container.innerHTML = '<p class="rs-r64-empty">No businesses</p>';
    return;
  }
  container.innerHTML = businesses.map((b, index) => `
    <article class="rs-r64-business-card" data-tone="${index % 4}">
      <span class="rs-r64-business-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 21h18M5 21V5l8-2v18M13 10l6 2v9M8 8v2m0 3v2m0 3v1"/></svg></span>
      <h4>${escapeAccessHtml(b.name)}</h4>
      <div class="rs-r64-business-meta"><span>${escapeAccessHtml(b.business_phone || "No business phone")}</span><span class="rs-r64-upi" data-configured="${Boolean(b.upi_id)}">${b.upi_id ? "UPI configured" : "UPI not configured"}</span></div>
      <div class="rs-r64-business-actions">
        <button type="button" data-r64-edit="${index}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1 12-12-4-4L4 15z"/></svg> Edit</button>
        <button type="button" data-r64-delete="${index}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg> Delete</button>
      </div>
    </article>`).join("");
  container.querySelectorAll('[data-r64-edit]').forEach(button => {
    button.addEventListener('click', () => openBusinessModal(businesses[Number(button.dataset.r64Edit)]));
  });
  container.querySelectorAll('[data-r64-delete]').forEach(button => {
    button.addEventListener('click', () => openDeleteModal(businesses[Number(button.dataset.r64Delete)].id));
  });
}

async function selectBusiness(
  id
) {

  const nextBusiness =
    String(
      id ||
      ""
    ).trim();


  if (!nextBusiness) {

    return;

  }


  /*
   * Do nothing when the already-active
   * business is tapped again.
   */

  if (
    String(
      currentBusiness ||
      ""
    ) ===
    nextBusiness
  ) {

    if (
      window.innerWidth <= 768 &&
      typeof window.showListPanel ===
      "function"
    ) {

      window.showListPanel();

    }


    return;

  }


  currentBusiness =
    nextBusiness;


  localStorage.setItem(
    "business",
    currentBusiness
  );


  const selected =
    (
      window.businesses ||
      []
    ).find(
      function (
        business
      ) {

        return String(
          business.id
        ) ===
          currentBusiness;

      }
    );


  businessName =
    selected
      ? selected.name
      : "My Business";


  if (
    typeof businessSelect !==
    "undefined" &&
    businessSelect
  ) {

    businessSelect.value =
      currentBusiness;

  }


  /*
   * Clear cached GET responses because the
   * selected business has changed.
   */

  if (
    typeof clearApiCache ===
    "function"
  ) {

    clearApiCache();

  }


  /*
   * IMPORTANT:
   *
   * Do NOT call:
   *
   *     loadBusinesses()
   *
   * here.
   *
   * We already have window.businesses.
   * Calling loadBusinesses() would request the
   * business list again and load Customers again.
   */


  await openCustomers();


  /*
   * WhatsApp status can load independently.
   * It does not need to block customer rendering.
   */

  if (
    typeof checkWhatsAppStatus ===
    "function"
  ) {

    Promise
      .resolve(
        checkWhatsAppStatus()
      )
      .catch(
        function (
          error
        ) {

          console.error(
            "[WHATSAPP STATUS]",
            error
          );

        }
      );

  }


  /*
   * Mobile: make sure list panel remains stable.
   */

  if (
    window.innerWidth <= 768 &&
    typeof window.showListPanel ===
    "function"
  ) {

    window.showListPanel();

  }

}

let editingBusinessId = null;

function openBusinessModal(business = null) {

  const modal = document.getElementById("businessModal");
  if (!modal) return;

  // ✅ detect edit mode
  const isEdit = !!business;
  editingBusinessId = business?.id || null;

  modal.innerHTML = `
    <div class="rs-r4-business-dialog rs-r4-business-form bg-gray-800 w-[95%] rounded-xl">

      <!-- HEADER -->
      <div class="rs-r4-dialog-head flex justify-between items-center">
        <div><small>BUSINESS PROFILE</small><h3>${isEdit ? "Edit Business" : "Add Business"}</h3><p>Business identity, WhatsApp connection and payment details.</p></div>

        <button onclick="closeBusinessModal()" class="text-gray-400 hover:text-white text-lg">
          ✕
        </button>
      </div>

      <div class="rs-r4-dialog-body">
      <section class="rs-r4-form-section"><h4>Business identity</h4>
      <!-- BUSINESS NAME -->
      <label class="rs-r4-field" for="bname"><span>Business name</span><input id="bname" value="${escapeAccessHtml(business?.name || "")}"
        placeholder="Business Name"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      </section><section class="rs-r4-form-section"><h4>Legacy WhatsApp · per-business fallback</h4><p class="rs-r6-config-help">Both provider profiles and the active environment-wide provider are configured in the WhatsApp_Config sheet. Leave the shared Legacy profile blank to retain this per-business connection.</p><div class="rs-r4-field-grid">
      <!-- WHATSAPP CONFIG -->
      <label class="rs-r4-field" for="instance_id"><span>Instance ID</span><input id="instance_id" value="${escapeAccessHtml(business?.instance_id || "")}"
        placeholder="Instance ID"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      <label class="rs-r4-field" for="access_token"><span>Access token</span><input id="access_token" type="password" autocomplete="off" value="${escapeAccessHtml(business?.access_token || "")}"
        placeholder="Access Token"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      <label class="rs-r4-field" for="api_url"><span>API URL</span><input id="api_url"
        value="${escapeAccessHtml(business?.api_url || "https://wagrow.cloud/api/send")}"
        placeholder="API URL"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      <!-- BUSINESS PHONE -->
      <label class="rs-r4-field" for="business_phone"><span>WhatsApp number</span><input id="business_phone" value="${escapeAccessHtml(business?.business_phone || "")}"
        placeholder="WhatsApp Number (91xxxxxxxxxx)"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      </div></section><section class="rs-r4-form-section"><h4>Payment details</h4><div class="rs-r4-field-grid">
      <!-- PAYMENT -->
      <label class="rs-r4-field" for="upi_id"><span>UPI ID</span><input id="upi_id" value="${escapeAccessHtml(business?.upi_id || "")}"
        placeholder="UPI ID"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      <label class="rs-r4-field" for="payee_name"><span>Payee name</span><input id="payee_name" value="${escapeAccessHtml(business?.payee_name || "")}"
        placeholder="Payee Name"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      <label class="rs-r4-field" for="qr_image"><span>QR image URL</span><input id="qr_image" value="${escapeAccessHtml(business?.qr_image || "")}"
        placeholder="QR Image URL"
        class="w-full p-2 bg-black text-white rounded mt-2 border border-gray-700"></label>

      </div></section>
      <!-- STATUS MESSAGE -->
      <div id="modalMsg" class="text-xs mt-3 hidden rounded p-2"></div>

      </div>
      <!-- ACTION BUTTONS -->
      <div class="rs-r4-dialog-foot flex gap-2">
        <button type="button" onclick="closeBusinessModal()" class="rs-r4-cancel">Cancel</button>

        <!-- SAVE -->
        <button id="saveBtn"
          onclick="saveBusiness()"
          class="bg-green-600 hover:bg-green-700 disabled:opacity-50 w-full p-2 rounded text-white flex justify-center items-center gap-2 transition">

          <span id="btnText">${isEdit ? "Update" : "Save"}</span>

          <span id="btnLoader"
            class="hidden w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin">
          </span>
        </button>

        <!-- DELETE (ONLY EDIT MODE) -->
        ${isEdit ? `
        <button type="button" onclick='openDeleteModal(${JSON.stringify(String(business.id))})'
          class="bg-red-600 hover:bg-red-700 px-4 rounded text-white">
          🗑
        </button>
        ` : ""}

      </div>

    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}


function closeBusinessModal() {
  const modal = document.getElementById("businessModal");
  if (!modal) return;

  modal.classList.add("hidden");
  modal.classList.remove("flex");
  modal.innerHTML = "";
}



function closeModal() {
  const modal = document.getElementById("businessModal");
  if (!modal) return;

  modal.classList.add("hidden");
  modal.classList.remove("flex");
  modal.innerHTML = "";
}



async function saveBusiness() {

  const modal = document.getElementById("businessModal");

  // =====================================
  // GET VALUES
  // =====================================
  const name =
    document.getElementById("bname")?.value.trim();

  const instance_id =
    document.getElementById("instance_id")?.value.trim();

  const access_token =
    document.getElementById("access_token")?.value.trim();

  const api_url =
    document.getElementById("api_url")?.value.trim();

  const business_phone =
    document.getElementById("business_phone")?.value.trim();

  const upi_id =
    document.getElementById("upi_id")?.value.trim();

  const payee_name =
    document.getElementById("payee_name")?.value.trim();

  const qr_image =
    document.getElementById("qr_image")?.value.trim();

  // =====================================
  // UI ELEMENTS
  // =====================================
  const msg = document.getElementById("modalMsg");
  const btn = document.getElementById("saveBtn");
  const loader = document.getElementById("btnLoader");
  const text = document.getElementById("btnText");

  // =====================================
  // VALIDATION
  // =====================================
  if (!name) {
    msg.className =
      "text-red-400 text-xs mt-2 bg-red-900/30 p-2 rounded";
    msg.innerText = "Business name required";
    msg.classList.remove("hidden");
    return;
  }

  if (!business_phone) {
    msg.className =
      "text-red-400 text-xs mt-2 bg-red-900/30 p-2 rounded";
    msg.innerText = "WhatsApp number required";
    msg.classList.remove("hidden");
    return;
  }

  // =====================================
  // AUTO FORMAT PHONE (91)
  // =====================================
  let phone = business_phone.replace(/\D/g, "");

  if (phone.length === 10) {
    phone = "91" + phone;
  }

  if (phone.length === 11 && phone.startsWith("0")) {
    phone = "91" + phone.slice(1);
  }

  if (phone.length !== 12 || !phone.startsWith("91")) {
    msg.className =
      "text-red-400 text-xs mt-2 bg-red-900/30 p-2 rounded";
    msg.innerText = "Enter valid mobile number (10 digit)";
    msg.classList.remove("hidden");
    return;
  }

  try {

    // =====================================
    // LOADING
    // =====================================
    loader.classList.remove("hidden");
    btn.disabled = true;

    // ✅ CHANGE TEXT BASED ON MODE
    text.innerText = editingBusinessId
      ? "Updating..."
      : "Saving...";

    // =====================================
    // API SAVE (ADD / UPDATE)
    // =====================================
    await apiPost({
      action: editingBusinessId
        ? "updateBusiness"
        : "addBusiness",

      // ✅ ONLY USED IN EDIT MODE
      id: editingBusinessId || "",

      name,
      instance_id,
      access_token,
      api_url,
      business_phone: phone,
      upi_id,
      payee_name,
      qr_image
    });

    // =====================================
    // SUCCESS
    // =====================================
    msg.className =
      "text-green-400 text-xs mt-2 bg-green-900/30 p-2 rounded";

    msg.innerText = editingBusinessId
      ? "Updated successfully ✅"
      : "Saved successfully ✅";

    msg.classList.remove("hidden");

    // Reload business list
    if (typeof loadBusinesses === "function") {
      await loadBusinesses();
    }

    setTimeout(() => {
      closeBusinessModal();
    }, 1200);

  } catch (e) {

    console.error(e);

    msg.className =
      "text-red-400 text-xs mt-2 bg-red-900/30 p-2 rounded";

    msg.innerText =
      editingBusinessId
        ? "Update failed ❌"
        : "Failed to save ❌";

    msg.classList.remove("hidden");

  } finally {

    loader.classList.add("hidden");

    // ✅ RESET TEXT BASED ON MODE
    text.innerText = editingBusinessId
      ? "Update"
      : "Save";

    btn.disabled = false;
  }
}

let deleteTargetId = null;

// OPEN MODAL
function openDeleteModal(id) {
  deleteTargetId = id;

  document.getElementById("deleteConfirmInput").value = "";
  document.getElementById("deleteMsg").classList.add("hidden");

  const modal = document.getElementById("deleteConfirmModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

// CLOSE MODAL
function closeDeleteModal() {
  const modal = document.getElementById("deleteConfirmModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

// CONFIRM DELETE
async function confirmDeleteAction() {

  const input = document.getElementById("deleteConfirmInput").value.trim();
  const msg = document.getElementById("deleteMsg");

  if (input.toUpperCase() !== "DELETE") {
    msg.className = "text-red-400 text-xs bg-red-900/30 p-2 rounded";
    msg.innerText = "Type DELETE correctly";
    msg.classList.remove("hidden");
    return;
  }

  const btn = document.getElementById("confirmDeleteBtn");
  const loader = document.getElementById("deleteLoader");
  const text = document.getElementById("deleteBtnText");

  try {

    // =========================
    // LOADING
    // =========================
    loader.classList.remove("hidden");
    text.innerText = "Deleting...";
    btn.disabled = true;

    const result = await apiPost({
      action: "deleteBusiness",
      id: deleteTargetId
    });
    if (result?.success !== true) throw new Error(result?.message || "Deletion could not be confirmed. Check Audit Log before retrying.");

    showToast("Deleted successfully 🗑", "success");

    // =========================
    // 🔥 CLOSE ALL MODALS
    // =========================
    closeDeleteModal();

    if (typeof closeBusinessModal === "function") {
      closeBusinessModal();
    }

    // =========================
    // 🔥 RESET CURRENT BUSINESS
    // =========================
    if(String(currentBusiness)===String(deleteTargetId)){localStorage.removeItem("business");currentBusiness = null;selectedCustomer=null;}

    // =========================
    // 🔥 FULL REFRESH UI
    // =========================
    localStorage.removeItem(BUSINESS_CACHE_KEY);
    if(businessLoadPromise) await businessLoadPromise;
    clearApiCache();
    localStorage.removeItem(BUSINESS_CACHE_KEY);
    try {await loadBusinesses();}catch(refreshError){showToast("Business deleted. Reload to refresh the business list.","error");}

  } catch (err) {

    console.error(err);

    msg.className = "text-red-400 text-xs bg-red-900/30 p-2 rounded";
    msg.innerText = err?.message || "Delete failed. Check Audit Log before retrying.";
    msg.classList.remove("hidden");

  } finally {

    loader.classList.add("hidden");
    text.innerText = "Delete";
    btn.disabled = false;
  }
}

