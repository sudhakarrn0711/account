/* =========================================================
   LEDGER APP
   AUTH + ACCESS MANAGEMENT
   ========================================================= */

console.log(
  "✅ auth.js access management loaded"
);


/* =========================================================
   PERMISSIONS
   ========================================================= */

const LEDGER_PERMISSIONS = [

  {
    group: "CUSTOMERS",
    items: [
      ["customers.view", "View Customers"],
      ["customers.add", "Add Customer"],
      ["customers.edit", "Edit Customer"],
      ["customers.delete", "Delete Customer"]
    ]
  },

  {
    group: "TRANSACTIONS",
    items: [
      ["transactions.view", "View Transactions"],
      ["transactions.add", "Add Transactions"],
      ["transactions.edit", "Edit Transactions"],
      ["transactions.delete", "Delete Transactions"]
    ]
  },

  {
    group: "CASHBOOK",
    items: [
      ["cashbook.view", "View Cashbook"],
      ["cashbook.add", "Add Entry"],
      ["cashbook.edit", "Edit Entry"],
      ["cashbook.delete", "Delete Entry"]
    ]
  },

  {
    group: "REPORTING",
    items: [
      ["dashboard.view", "Dashboard"],
      ["reports.view", "Reports"],
      ["reports.export", "Export"]
    ]
  },

  {
    group: "ADMINISTRATION",
    items: [
      ["business.add", "Add Business"],
      ["business.manage", "Manage Business"],
      ["users.manage", "Manage Users"]
    ]
  }

];


/* =========================================================
   ROLE DEFAULTS
   ========================================================= */

const LEDGER_ROLE_DEFAULTS = {

  owner: [
    "*"
  ],

  admin: [
    "customers.view",
    "customers.add",
    "customers.edit",
    "customers.delete",

    "transactions.view",
    "transactions.add",
    "transactions.edit",
    "transactions.delete",

    "cashbook.view",
    "cashbook.add",
    "cashbook.edit",
    "cashbook.delete",

    "dashboard.view",
    "reports.view",
    "reports.export",

    "business.add",
    "business.manage",
    "users.manage"
  ],

  manager: [
    "customers.view",
    "customers.add",
    "customers.edit",

    "transactions.view",
    "transactions.add",
    "transactions.edit",

    "cashbook.view",
    "cashbook.add",
    "cashbook.edit",

    "dashboard.view",
    "reports.view",
    "reports.export"
  ],

  staff: [
    "customers.view",
    "customers.add",

    "transactions.view",
    "transactions.add",

    "cashbook.view",
    "cashbook.add"
  ],

  viewer: [
    "customers.view",
    "transactions.view",
    "cashbook.view",
    "dashboard.view",
    "reports.view"
  ]

};


/* =========================================================
   CURRENT SESSION
   ========================================================= */

function getLoggedInUsername() {

  return (
    sessionStorage.getItem("username") ||
    "User"
  );

}


function getLoggedInRole() {

  return (
    sessionStorage.getItem("role") ||
    "user"
  );

}


function normalizeRole(role) {

  return String(role || "")
    .trim()
    .toLowerCase();

}


function getRoleDisplayName(role) {

  switch (normalizeRole(role)) {

    case "owner":
      return "Owner";

    case "admin":
      return "Administrator";

    case "manager":
      return "Manager";

    case "staff":
      return "Staff";

    case "viewer":
      return "Viewer";

    default:
      return role || "User";

  }

}


/* =========================================================
   ACCESS PARSER
   ========================================================= */

function getLoggedInAccess() {

  const raw =
    sessionStorage.getItem("access");

  const role =
    normalizeRole(
      getLoggedInRole()
    );


  /*
   * No explicit access stored.
   * Fall back to role template.
   */
  if (!raw) {

    return [
      ...(LEDGER_ROLE_DEFAULTS[role] || [])
    ];

  }


  let parsedAccess = [];


  /*
   * Support JSON array/object.
   */
  try {

    const parsed =
      JSON.parse(raw);


    if (Array.isArray(parsed)) {

      parsedAccess =
        parsed.map(String);

    }
    else if (
      parsed &&
      typeof parsed === "object"
    ) {

      parsedAccess =
        Object
          .entries(parsed)
          .filter(([, allowed]) => !!allowed)
          .map(([permission]) => permission);

    }

  }
  catch (error) {

    /*
     * Not JSON.
     * Continue as comma-separated text.
     */

  }


  /*
   * Normal CSV value.
   */
  if (!parsedAccess.length) {

    parsedAccess =
      String(raw)
        .split(",")
        .map(value => value.trim())
        .filter(Boolean);

  }


  /*
   * Full access.
   */
  if (parsedAccess.includes("*")) {

    return ["*"];

  }


  /*
   * Allow simple Config values:
   *
   * manager
   * staff
   * viewer
   * admin
   * owner
   */
  if (
    parsedAccess.length === 1
  ) {

    const templateName =
      normalizeRole(
        parsedAccess[0]
      );


    if (
      LEDGER_ROLE_DEFAULTS[
      templateName
      ]
    ) {

      return [
        ...LEDGER_ROLE_DEFAULTS[
        templateName
        ]
      ];

    }

  }


  /*
   * Otherwise this is a custom permission list.
   */
  return parsedAccess;

}


/* =========================================================
   CURRENT USER PERMISSION CHECK
   ========================================================= */

function hasAccess(permission) {

  const role =
    normalizeRole(
      getLoggedInRole()
    );


  if (role === "owner") {
    return true;
  }


  const access =
    getLoggedInAccess();


  if (
    access.includes("*") ||
    access.includes(permission)
  ) {
    return true;
  }


  /*
   * Compatibility fallback:
   *
   * Your backend already returns role + access.
   * If older Admin sessions have no access value,
   * don't suddenly break the working application.
   */
  if (
    access.length === 0 &&
    role === "admin"
  ) {
    return true;
  }


  return false;

}


/* =========================================================
   SESSION UI
   ========================================================= */

function renderLoggedInUser() {

  const username =
    document.getElementById(
      "sidebarUsername"
    );

  const role =
    document.getElementById(
      "sidebarUserRole"
    );


  if (username) {

    username.textContent =
      getLoggedInUsername();

  }


  if (role) {

    role.textContent =
      getRoleDisplayName(
        getLoggedInRole()
      );

  }


  const usersButton =
    document.getElementById(
      "usersAccessMenuBtn"
    );


  if (usersButton) {

    if (
      hasAccess("users.manage")
    ) {

      usersButton.classList.remove(
        "hidden"
      );

      usersButton.classList.add(
        "flex"
      );

    }
    else {

      usersButton.classList.add(
        "hidden"
      );

      usersButton.classList.remove(
        "flex"
      );

    }

  }

}


/* =========================================================
   LOGOUT
   ========================================================= */

function logoutUser() {
  const waToken = sessionStorage.getItem("ledgerWaSession");
  const waEnv = sessionStorage.getItem("env");
  if (waToken && waEnv && typeof API === "string") {
    fetch(API, {method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"waSessionLogout",env:waEnv,sessionToken:waToken}),keepalive:true}).catch(()=>{});
  }
  sessionStorage.removeItem("ledgerWaSession");

  sessionStorage.removeItem(
    "isLoggedIn"
  );

  sessionStorage.removeItem(
    "username"
  );

  sessionStorage.removeItem(
    "role"
  );

  sessionStorage.removeItem(
    "access"
  );

  sessionStorage.removeItem(
    "env"
  );


  sessionStorage.removeItem(
    "business_access"
  );

  window.location.replace(
    "login.html"
  );

}


/* =========================================================
   TEMPORARY ACCESS USER STORAGE
   =========================================================
   IMPORTANT:
   This makes the management UI fully functional locally.

   It does NOT replace backend authorization.

   Once backend user-management actions are available,
   only loadAccessUsers() and saveAccessUser() need to
   be changed to API calls.
   ========================================================= */

const ACCESS_USERS_KEY =
  "ledgerAccessUsersV1";


let accessUsersCache = [];


async function loadAccessUsers() {

  try {

    const response =
      await apiGet(
        "getAccessUsers"
      );


    if (
      !response ||
      response.success !== true ||
      !Array.isArray(
        response.users
      )
    ) {

      throw new Error(
        response?.message ||
        "Unable to load users"
      );

    }


    accessUsersCache =
      response.users.map(
        user => {

          const businessRaw =
            String(
              user.business_access ||
              ""
            ).trim();


          const businesses =
            businessRaw === "*"
              ? ["*"]
              : businessRaw
                .split(",")
                .map(
                  value =>
                    value.trim()
                )
                .filter(Boolean);


          const accessRaw =
            String(
              user.access ||
              user.role ||
              ""
            ).trim();


          let permissions;


          if (accessRaw === "*") {

            permissions = ["*"];

          }
          else if (
            LEDGER_ROLE_DEFAULTS[
            normalizeRole(
              accessRaw
            )
            ]
          ) {

            permissions = [
              ...LEDGER_ROLE_DEFAULTS[
              normalizeRole(
                accessRaw
              )
              ]
            ];

          }
          else {

            permissions =
              accessRaw
                .split(",")
                .map(
                  value =>
                    value.trim()
                )
                .filter(Boolean);

          }


          return {

            id:
              String(
                user.row ||
                user.username
              ),

            row:
              user.row,

            username:
              user.username,

            role:
              normalizeRole(
                user.role
              ),

            businesses,

            permissions,

            active:
              user.active !== false

          };

        }
      );


    ledgerUsersLoadFailed = false;
    return accessUsersCache;


  }
  catch (error) {

    ledgerUsersLoadFailed = true;
    console.error(
      "[ACCESS USERS LOAD]",
      error
    );


    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "Unable to load users.",
        "error"
      );

    }


    return [];

  }

}








/* =========================================================
   BUSINESS HELPERS
   ========================================================= */

function getAccessBusinesses() {

  return (
    window.businesses ||
    []
  ).map(
    business => ({

      id:
        String(
          business.id ?? ""
        ),

      name:
        business.name ||
        "Business"

    })
  );

}


/* =========================================================
   MODAL
   ========================================================= */

// R5: embedded directory, reusing the original permissions and editor.
function leaveLedgerUsersWorkspace() {
  window.ledger692Close?.();
  const root = document.getElementById("appRoot");
  if (!root || root.dataset.ledgerView !== "users") return;
  delete root.dataset.ledgerView;
  document.getElementById("ledgerUsersWorkspace")?.classList.add("hidden");
  closeUsersAccess();
}

let ledgerUsersRefreshing = false;
let ledgerUsersLoadFailed = false;

async function refreshLedgerAccessDirectory() {
  if (!hasAccess("users.manage") || ledgerUsersRefreshing) return;
  ledgerUsersRefreshing = true;
  const button = document.getElementById("ledgerUserRefresh");
  const add = document.getElementById("addAccessUserBtn");
  const count = document.getElementById("ledgerUserCount");
  if (button) button.disabled = true;
  if (add) add.disabled = true;
  if (count) count.textContent = "Loading users…";
  const rows = document.getElementById("accessUserList");
  if (rows) rows.innerHTML = '<tr><td colspan="5" class="rs-r5-user-empty">Loading users…</td></tr>';
  try {
    ledgerUsersLoadFailed = false;
    await loadAccessUsers();
  } finally {
    ledgerUsersRefreshing = false;
    if (button) button.disabled = false;
    if (add) add.disabled = false;
    renderAccessUserList();
  }
}

async function openUsersAccess() {
  if (!hasAccess("users.manage")) {
    if (typeof showToast === "function") showToast("You do not have permission to manage users.", "error");
    return;
  }
  const root = document.getElementById("appRoot");
  const view = document.getElementById("ledgerUsersWorkspace");
  if (!root || !view) return;
  window.ledger692Close?.();
  root.dataset.ledgerView = "users";
  view.classList.remove("hidden");
  closeUsersAccess();
  const menu = document.getElementById("usersAccessMenuBtn");
  if (menu && typeof setActiveMenu === "function") setActiveMenu(menu);
  if (window.innerWidth <= 768) {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) { sidebar.style.transform = "translateX(-100%)"; sidebar.classList.remove("open"); }
    document.querySelectorAll("#sidebarOverlay").forEach(el => el.classList.add("hidden"));
  }
  view.scrollTop = 0;
  await refreshLedgerAccessDirectory();
}

function closeUsersAccess() {
  const modal = document.getElementById("usersAccessModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function renderAccessUserList() {
  const container = document.getElementById("accessUserList");
  if (!container || ledgerUsersRefreshing) return;
  if (!hasAccess("users.manage")) { container.replaceChildren(); leaveLedgerUsersWorkspace(); return; }
  const users = accessUsersCache;
  const filter = (document.getElementById("ledgerUserSearch")?.value || "").trim().toLowerCase();
  const admins = users.filter(u => ["owner", "admin"].includes(normalizeRole(u.role))).length;
  const stats = {ledgerUserTotal: users.length, ledgerUserAdmins: admins, ledgerUserOther: users.length - admins};
  for (const [id, value] of Object.entries(stats)) {
    const el = document.getElementById(id);
    if (el) el.textContent = ledgerUsersLoadFailed ? "—" : value;
  }
  const permissionNames = new Map(LEDGER_PERMISSIONS.flatMap(group => group.items));
  const shown = users.filter(u => [u.username, getRoleDisplayName(u.role), formatUserBusinessAccess(u), ...(u.permissions || []).map(v => permissionNames.get(v) || v)].join(" ").toLowerCase().includes(filter));
  const count = document.getElementById("ledgerUserCount");
  if (count) count.textContent = ledgerUsersLoadFailed ? "Unable to load users. Select Refresh to retry." : `${shown.length} of ${users.length} user(s) shown`;
  if (ledgerUsersLoadFailed || !shown.length) {
    container.innerHTML = `<tr><td colspan="5" class="rs-r5-user-empty">${ledgerUsersLoadFailed ? "Unable to load the team directory." : filter ? "No matching users." : "No users yet."}</td></tr>`;
    return;
  }
  const pill = (value, tone) => `<span class="rs-users-pill" data-tone="${tone}">${escapeAccessHtml(value)}</span>`;
  const tones = ["violet", "teal", "blue", "amber", "pink"];
  container.innerHTML = shown.map(u => {
    const role = normalizeRole(u.role);
    const owner = role === "owner";
    const ownAccount = String(u.username || "").trim().toLowerCase() === String(getLoggedInUsername() || "").trim().toLowerCase();
    const permissions = Array.isArray(u.permissions) ? u.permissions : [];
    const chips = permissions.includes("*") ? pill("All permissions", "teal") : permissions.map((v,i) => pill(permissionNames.get(v) || v, tones[i % tones.length])).join("") || pill("No permissions", "amber");
    const id = escapeAccessHtml(u.id);
    return `<tr><td><strong>${escapeAccessHtml(u.username)}</strong></td><td>${pill(getRoleDisplayName(role), owner || role === "admin" ? "violet" : role === "viewer" ? "amber" : "blue")}</td><td><div class="rs-r5-business-access">${pill(formatUserBusinessAccess(u), "blue")}</div><div class="rs-r5-access-chips">${chips}</div></td><td>${pill(u.active ? "Active" : "Disabled", u.active ? "teal" : "pink")}</td><td class="rs-r5-user-actions"><button type="button" data-access-manage="${id}" data-tone="blue">Edit</button><button type="button" data-access-password="${id}" data-tone="amber">Password</button>${owner || ownAccount ? "" : `<button type="button" data-access-delete="${id}" data-tone="pink">Delete</button>`}</td></tr>`;
  }).join("");
  container.querySelectorAll("[data-access-manage]").forEach(b => b.onclick = () => editAccessUser(b.dataset.accessManage));
  container.querySelectorAll("[data-access-password]").forEach(b => b.onclick = () => {
    editAccessUser(b.dataset.accessPassword);
    const input = document.getElementById("accessPassword");
    if (input) {
      const title = document.getElementById("ledgerAccessDialogTitle");
      if (title) title.textContent = "Change password";
      input.focus(); input.scrollIntoView({block:"nearest"});
    }
  });
  container.querySelectorAll("[data-access-delete]").forEach(b => b.onclick = async () => {
    if (!hasAccess("users.manage") || b.disabled) return;
    const user = accessUsersCache.find(u => String(u.id) === b.dataset.accessDelete);
    if (!user) return;
    // Use the original permission-checked deletion flow directly from the directory.
    const view = document.getElementById("ledgerUsersWorkspace");
    if (view?.inert) return;
    if (view) view.inert = true;
    try { await deleteAccessUser(user.id, user.username, user.role); }
    finally { if (view) view.inert = false; }
  });
}

/* =========================================================
   BUSINESS DISPLAY
   ========================================================= */

function formatUserBusinessAccess(user) {

  const selected =
    Array.isArray(
      user.businesses
    )
      ? user.businesses
      : [];


  if (
    selected.includes("*")
  ) {
    return "All businesses";
  }


  const businesses =
    getAccessBusinesses();


  const names =
    businesses
      .filter(
        business =>
          selected.includes(
            business.id
          )
      )
      .map(
        business =>
          business.name
      );


  return (
    names.join(", ") ||
    "No business access"
  );

}


/* =========================================================
   EMPTY STATE
   ========================================================= */

function showAccessEmptyState() {
  closeUsersAccess();

  const editor =
    document.getElementById(
      "accessEditor"
    );

  const emptyState =
    document.getElementById(
      "accessEmptyState"
    );

  const footer =
    document.getElementById(
      "accessEditorFooter"
    );


  if (editor) {

    editor.classList.add(
      "hidden"
    );

    editor.classList.remove(
      "flex"
    );

  }


  if (footer) {

    footer.classList.add(
      "hidden"
    );

  }


  if (emptyState) {

    emptyState.classList.remove(
      "hidden"
    );

    emptyState.classList.add(
      "flex"
    );

  }


}


/* =========================================================
   NEW USER
   ========================================================= */

function newAccessUser() {

  renderAccessEditor({

    id: "",

    username: "",

    role: "staff",

    businesses: [],

    permissions: [
      ...LEDGER_ROLE_DEFAULTS.staff
    ],

    active: true

  });

}


/* =========================================================
   EDIT USER
   ========================================================= */

function editAccessUser(id) {

  const user =
    accessUsersCache.find(
      item =>
        String(item.id) ===
        String(id)
    );


  if (!user) {

    console.error(
      "Access user not found:",
      id
    );

    return;

  }


  renderAccessEditor(
    user
  );

}


/* =========================================================
   EDITOR
   ========================================================= */

function renderAccessEditor(user) {
  if (!hasAccess("users.manage")) return;
  const dialog = document.getElementById("usersAccessModal");
  if (!dialog) return;
  dialog.classList.remove("hidden");
  dialog.classList.add("flex");
  const title = document.getElementById("ledgerAccessDialogTitle");
  if (title) title.textContent = user.id ? "Edit user" : "Add user";


  const editor =
    document.getElementById(
      "accessEditor"
    );

  const scroll =
    document.getElementById(
      "accessEditorScroll"
    );

  const emptyState =
    document.getElementById(
      "accessEmptyState"
    );

  const rightPanel =
    document.getElementById(
      "accessRightPanel"
    );

  const footer =
    document.getElementById(
      "accessEditorFooter"
    );

  const saveButton =
    document.getElementById(
      "saveAccessBtn"
    );

  const deleteButton =
    document.getElementById(
      "deleteAccessUserBtn"
    );


  if (!editor || !scroll) {

    console.error(
      "Access editor elements not found"
    );

    return;

  }


  /* ================================
     SHOW RIGHT EDITOR
  ================================= */

  if (rightPanel) {

    rightPanel.classList.remove(
      "hidden"
    );

    rightPanel.classList.add(
      "flex"
    );

  }


  if (emptyState) {

    emptyState.classList.add(
      "hidden"
    );

    emptyState.classList.remove(
      "flex"
    );

  }


  editor.classList.remove(
    "hidden"
  );

  editor.classList.add(
    "flex"
  );


  if (footer) {

    footer.classList.remove(
      "hidden"
    );

  }


  /* ================================
     USER DATA
  ================================= */

  const businesses =
    getAccessBusinesses();


  const selectedBusinesses =
    Array.isArray(
      user.businesses
    )
      ? user.businesses.map(
        String
      )
      : [];


  const permissions =
    Array.isArray(
      user.permissions
    )
      ? user.permissions
      : [];


  const allPermissions =
    permissions.includes("*");


  /* ================================
     EDITOR CONTENT
  ================================= */

  scroll.innerHTML = `

    <div
      class="
        max-w-2xl
        mx-auto
        space-y-5
      "
    >

<!-- MOBILE BACK -->

<div class="md:hidden">

  <button
    type="button"
    onclick="showAccessEmptyState()"
    class="
      bg-gray-800
      text-gray-200
      px-3
      py-2
      rounded-lg
      text-sm
    "
  >
    ← Users
  </button>

</div>


<!-- TITLE -->

<div>

        <div
          class="
            text-lg
            font-semibold
            text-white
          "
        >
          ${user.id
      ? "Edit User"
      : "Add User"
    }
        </div>


        <div
          class="
            text-xs
            text-gray-500
            mt-1
          "
        >
          Configure role, business access and permissions.
        </div>

      </div>


      <!-- =========================
           USERNAME
      ========================== -->

      <div>

        <label
          class="
            text-xs
            text-gray-400
            block
            mb-2
          "
        >
          Username
        </label>


        <input
          id="accessUsername"
          type="text"

          value="${escapeAccessHtml(
      user.username || ""
    )}"

          class="
            w-full
            bg-gray-900
            border
            border-gray-700
            rounded-xl
            px-3
            py-2.5
            text-white
            outline-none
            focus:border-blue-500
          "
        />

      </div>


      <!-- =========================
           PASSWORD
      ========================== -->

      <div>

        <label
          class="
            text-xs
            text-gray-400
            block
            mb-2
          "
        >
          Password
        </label>


        <input
          id="accessPassword"
          type="password"

          autocomplete="new-password"

          placeholder="${user.username
      ? "Leave blank to keep existing password"
      : "Enter password"
    }"

          class="
            w-full
            bg-gray-900
            border
            border-gray-700
            rounded-xl
            px-3
            py-2.5
            text-white
            outline-none
            focus:border-blue-500
          "
        />


        ${user.username
      ? `

              <div
                class="
                  text-[11px]
                  text-gray-500
                  mt-1
                "
              >
                Leave blank unless you want to change the password.
              </div>

            `
      : ""
    }

      </div>


      <!-- =========================
           ROLE
      ========================== -->

      <div>

        <label
          class="
            text-xs
            text-gray-400
            block
            mb-2
          "
        >
          Role
        </label>


        <select
          id="accessRole"

          class="
            w-full
            bg-gray-900
            border
            border-gray-700
            rounded-xl
            px-3
            py-2.5
            text-white
          "
        >

          ${[
      "owner",
      "admin",
      "manager",
      "staff",
      "viewer"
    ]
      .map(role => `

              <option
                value="${role}"

                ${normalizeRole(
        user.role
      ) === role
          ? "selected"
          : ""
        }
              >

                ${getRoleDisplayName(
          role
        )}

              </option>

            `)
      .join("")}

        </select>

      </div>


      <!-- =========================
           ACTIVE USER
      ========================== -->

      <div
        class="
          bg-gray-900/70
          border
          border-gray-800
          rounded-xl
          p-4
        "
      >

        <label
          class="
            flex
            items-center
            justify-between
            gap-4
            cursor-pointer
          "
        >

          <div>

            <div
              class="
                text-sm
                font-medium
                text-gray-200
              "
            >
              Active user
            </div>


            <div
              class="
                text-xs
                text-gray-500
                mt-1
              "
            >
              Disabled users cannot sign in.
            </div>

          </div>


          <input
            id="accessActive"
            type="checkbox"

            ${user.active !== false
      ? "checked"
      : ""
    }

            class="
              w-5
              h-5
            "
          />

        </label>

      </div>


      <!-- =========================
           BUSINESS ACCESS
      ========================== -->

      <div
        class="
          bg-gray-900/70
          border
          border-gray-800
          rounded-xl
          p-4
        "
      >

        <div
          class="
            text-xs
            font-semibold
            text-gray-300
            mb-3
          "
        >
          BUSINESS ACCESS
        </div>


        <!-- ALL BUSINESSES -->

        <label
          class="
            flex
            items-center
            gap-3
            py-2
            cursor-pointer
          "
        >

          <input
            id="accessAllBusinesses"
            type="checkbox"

            ${selectedBusinesses
      .includes("*")
      ? "checked"
      : ""
    }
          />


          <span
            class="
              text-sm
              text-gray-200
            "
          >
            All businesses
          </span>

        </label>


        <!-- BUSINESS LIST -->

        <div
          id="accessBusinessOptions"

          class="
            pl-5
            border-l
            border-gray-800
            mt-1
          "
        >

          ${businesses
      .map(
        business => {

          const businessId =
            String(
              business.id
            );


          return `

                  <label
                    class="
                      flex
                      items-center
                      gap-3
                      py-2
                      cursor-pointer
                    "
                  >

                    <input
                      type="checkbox"

                      data-access-business="${escapeAccessHtml(
            businessId
          )}"

                      ${selectedBusinesses
              .includes(
                businessId
              )
              ? "checked"
              : ""
            }
                    />


                    <span
                      class="
                        text-sm
                        text-gray-300
                      "
                    >

                      ${escapeAccessHtml(
              business.name
            )}

                    </span>

                  </label>

                `;

        }
      )
      .join("")}

        </div>

      </div>


      <!-- =========================
           PERMISSIONS
      ========================== -->

      ${LEDGER_PERMISSIONS
      .map(
        group => `

            <div
              class="
                bg-gray-900/70
                border
                border-gray-800
                rounded-xl
                p-4
              "
            >

              <div
                class="
                  text-xs
                  font-semibold
                  text-gray-400
                  mb-2
                "
              >

                ${escapeAccessHtml(
          group.group
        )}

              </div>


              ${group.items
            .map(
              ([key, label]) => `

                    <label
                      class="
                        flex
                        items-center
                        gap-3
                        py-2
                        cursor-pointer
                      "
                    >

                      <input
                        type="checkbox"

                        data-access-permission="${escapeAccessHtml(
                key
              )}"

                        ${allPermissions ||
                  permissions.includes(
                    key
                  )
                  ? "checked"
                  : ""
                }
                      />


                      <span
                        class="
                          text-sm
                          text-gray-200
                        "
                      >

                        ${escapeAccessHtml(
                  label
                )}

                      </span>

                    </label>

                  `
            )
            .join("")}

            </div>

          `
      )
      .join("")}


      <!-- BOTTOM SPACE -->

      <div class="h-2"></div>

    </div>

  `;


  /* ================================
     FIXED SAVE BUTTON
  ================================= */

  if (saveButton) {

    saveButton.onclick =
      () => {

        saveAccessEditor(
          user.id || ""
        );

      };

  }

  /* ================================
   DELETE USER BUTTON
================================= */

  if (deleteButton) {

    const isExistingUser =
      !!user.id &&
      !!user.username;

    const isOwner =
      normalizeRole(
        user.role
      ) === "owner";

    const isCurrentUser =
      String(
        user.username || ""
      )
        .trim()
        .toLowerCase() ===
      String(
        getLoggedInUsername() || ""
      )
        .trim()
        .toLowerCase();


    /*
     * Delete is available only for:
     *
     * - existing users
     * - non-owner users
     * - not the currently logged-in user
     */
    if (
      isExistingUser &&
      !isOwner &&
      !isCurrentUser
    ) {

      deleteButton.classList.remove(
        "hidden"
      );

      deleteButton.disabled =
        false;

      deleteButton.onclick =
        () => {

          deleteAccessUser(
            user.id,
            user.username,
            user.role
          );

        };

    }
    else {

      deleteButton.classList.add(
        "hidden"
      );

      deleteButton.disabled =
        true;

      deleteButton.onclick =
        null;

    }

  }


  /* ================================
     ROLE CHANGE
  ================================= */

  const roleSelect =
    document.getElementById(
      "accessRole"
    );


  roleSelect?.addEventListener(
    "change",
    () => {

      applyRoleTemplate(
        roleSelect.value
      );

    }
  );


  /* ================================
     BUSINESS CHECKBOX STATE
  ================================= */

  updateBusinessAccessState();


  document
    .getElementById(
      "accessAllBusinesses"
    )
    ?.addEventListener(
      "change",
      updateBusinessAccessState
    );


  /* START EDITOR FROM TOP */

  scroll.scrollTop = 0;

}


/* =========================================================
   BUSINESS CHECKBOX STATE
   ========================================================= */

function updateBusinessAccessState() {

  const all =
    document.getElementById(
      "accessAllBusinesses"
    );


  const disabled =
    !!all?.checked;


  document
    .querySelectorAll(
      "[data-access-business]"
    )
    .forEach(
      checkbox => {

        checkbox.disabled =
          disabled;

      }
    );

}


/* =========================================================
   ROLE TEMPLATE
   ========================================================= */

function applyRoleTemplate(role) {

  const defaults =
    LEDGER_ROLE_DEFAULTS[
    normalizeRole(role)
    ] || [];


  const all =
    defaults.includes("*");


  document
    .querySelectorAll(
      "[data-access-permission]"
    )
    .forEach(
      checkbox => {

        checkbox.checked =
          all ||
          defaults.includes(
            checkbox.dataset
              .accessPermission
          );

      }
    );

}


/* =========================================================
   DELETE ACCESS USER
   ========================================================= */

function confirmLedgerUserDelete(username) {
  return new Promise(resolve => {
    const overlay = document.getElementById("modal");
    if (!overlay) { resolve(false); return; }
    overlay.innerHTML = `<div class="rs-r5-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="rsUserDeleteTitle"><div class="rs-r5-delete-head"><span>SECURITY WORKSPACE</span><h3 id="rsUserDeleteTitle">Delete user?</h3></div><div class="rs-r5-delete-body"><p>Delete <strong>${escapeAccessHtml(username)}</strong>?</p><p>This will permanently remove this user's login access.</p></div><div class="rs-r5-delete-footer"><button type="button" data-rs-user-cancel>Cancel</button><button type="button" data-rs-user-confirm>Delete user</button></div></div>`;
    overlay.classList.remove("hidden");
    const finish = value => { overlay.classList.add("hidden"); overlay.innerHTML = ""; resolve(value); };
    overlay.querySelector("[data-rs-user-cancel]").onclick = () => finish(false);
    overlay.querySelector("[data-rs-user-confirm]").onclick = () => finish(true);
    overlay.querySelector("[data-rs-user-cancel]").focus();
  });
}

async function deleteAccessUser(
  existingId,
  username,
  role
) {

  /*
   * Permission check.
   */
  if (
    !hasAccess(
      "users.manage"
    )
  ) {

    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "You do not have permission to delete users.",
        "error"
      );

    }

    return;
  }


  const cleanUsername =
    String(
      username || ""
    ).trim();


  if (!cleanUsername) {

    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "Invalid user.",
        "error"
      );

    }

    return;
  }


  /*
   * OWNER PROTECTION
   */
  if (
    normalizeRole(role) ===
    "owner"
  ) {

    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "The Owner account cannot be deleted.",
        "error"
      );

    }

    return;
  }


  /*
   * CURRENT LOGIN PROTECTION
   */
  if (
    cleanUsername
      .toLowerCase() ===
    String(
      getLoggedInUsername() || ""
    )
      .trim()
      .toLowerCase()
  ) {

    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "You cannot delete the account you are currently signed in with.",
        "error"
      );

    }

    return;
  }


  /*
   * CONFIRM DELETE
   */
  const confirmed = await confirmLedgerUserDelete(cleanUsername);

  if (!confirmed) {
    return;
  }


  const deleteButton =
    document.getElementById(
      "deleteAccessUserBtn"
    );


  const saveButton =
    document.getElementById(
      "saveAccessBtn"
    );


  /*
   * LOCK BUTTONS DURING REQUEST
   */
  if (deleteButton) {

    deleteButton.disabled =
      true;

    deleteButton.textContent =
      "Deleting...";

  }


  if (saveButton) {

    saveButton.disabled =
      true;

  }


  try {

    const response =
      await apiPost({

        action:
          "deleteAccessUser",

        username:
          cleanUsername

      });


    if (
      !response ||
      response.success !== true
    ) {

      throw new Error(
        response?.message ||
        "Unable to delete user"
      );

    }


    /*
     * RELOAD USERS FROM CONFIG
     */
    await loadAccessUsers();


    /*
     * REFRESH LEFT USER LIST
     */
    renderAccessUserList();


    /*
     * CLEAR RIGHT EDITOR
     */
    showAccessEmptyState();


    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        `User "${cleanUsername}" deleted.`,
        "success"
      );

    }

  }
  catch (error) {

    console.error(
      "[DELETE ACCESS USER]",
      error
    );


    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        error.message ||
        "Unable to delete user.",
        "error"
      );

    }

  }
  finally {

    /*
     * The editor normally disappears after
     * successful deletion. These resets matter
     * if the API request failed.
     */
    if (deleteButton) {

      deleteButton.disabled =
        false;

      deleteButton.textContent =
        "🗑 Delete User";

    }


    if (saveButton) {

      saveButton.disabled =
        false;

    }

  }

}

/* =========================================================
   SAVE EDITOR
   ========================================================= */

async function saveAccessEditor(
  existingId
) {

  const username =
    document
      .getElementById(
        "accessUsername"
      )
      ?.value
      .trim();


  const password =
    document
      .getElementById(
        "accessPassword"
      )
      ?.value || "";


  const role =
    normalizeRole(
      document
        .getElementById(
          "accessRole"
        )
        ?.value
    );


  const active =
    document
      .getElementById(
        "accessActive"
      )
      ?.checked !== false;


  if (!username) {

    showToast?.(
      "Enter a username.",
      "error"
    );

    return;

  }


  /*
   * New user requires password.
   */
  if (
    !existingId &&
    !password
  ) {

    showToast?.(
      "Enter a password for the new user.",
      "error"
    );

    return;

  }


  const allBusinesses =
    document
      .getElementById(
        "accessAllBusinesses"
      )
      ?.checked;


  const businesses =
    allBusinesses
      ? ["*"]
      : Array.from(
        document.querySelectorAll(
          "[data-access-business]:checked"
        )
      )
        .map(
          checkbox =>
            checkbox.dataset
              .accessBusiness
        );


  /*
   * Collect selected permissions.
   */
  const permissions =
    Array.from(
      document.querySelectorAll(
        "[data-access-permission]:checked"
      )
    )
      .map(
        checkbox =>
          checkbox.dataset
            .accessPermission
      );


  /*
   * If selected permissions exactly match
   * the selected role template, store only
   * the role name in Config.
   *
   * Otherwise store custom CSV permissions.
   */
  const roleDefaults =
    LEDGER_ROLE_DEFAULTS[
    role
    ] || [];


  let accessValue = "";


  if (
    roleDefaults.includes("*")
  ) {

    accessValue = "*";

  }
  else {

    const selectedSorted =
      [...permissions].sort();


    const defaultsSorted =
      [...roleDefaults].sort();


    const matchesRole =
      JSON.stringify(
        selectedSorted
      ) ===
      JSON.stringify(
        defaultsSorted
      );


    accessValue =
      matchesRole
        ? role
        : permissions.join(",");

  }


  const businessAccessValue =
    businesses.includes("*")
      ? "*"
      : businesses.join(",");


  const saveButton =
    document.getElementById(
      "saveAccessBtn"
    );


  if (saveButton) {

    saveButton.disabled = true;

    saveButton.textContent =
      "Saving...";

  }


  try {

    const response =
      await apiPost({

        action:
          "saveAccessUser",

        username,

        password,

        role,

        access:
          accessValue,

        business_access:
          businessAccessValue,

        active

      });


    if (
      !response ||
      response.success !== true
    ) {

      throw new Error(
        response?.message ||
        "Unable to save user"
      );

    }


    showToast?.(
      existingId
        ? "User access updated."
        : "User created.",
      "success"
    );


    await loadAccessUsers();


    renderAccessUserList();


    showAccessEmptyState();

  }
  catch (error) {

    console.error(
      "[SAVE ACCESS USER]",
      error
    );


    showToast?.(
      error.message ||
      "Unable to save user.",
      "error"
    );

  }
  finally {

    if (saveButton) {

      saveButton.disabled =
        false;

      saveButton.textContent =
        "Save Access";

    }

  }

}


/* =========================================================
   HTML ESCAPE
   ========================================================= */

function escapeAccessHtml(value) {

  return String(
    value ?? ""
  )
    .replaceAll(
      "&",
      "&amp;"
    )
    .replaceAll(
      "<",
      "&lt;"
    )
    .replaceAll(
      ">",
      "&gt;"
    )
    .replaceAll(
      '"',
      "&quot;"
    )
    .replaceAll(
      "'",
      "&#039;"
    );

}


/* =========================================================
   INITIALIZE
   ========================================================= */

document.addEventListener(
  "DOMContentLoaded",
  () => {

    if (
      sessionStorage.getItem(
        "isLoggedIn"
      ) !== "true"
    ) {

      window.location.replace(
        "login.html"
      );

      return;

    }


    renderLoggedInUser();

  }
);


/* =========================================================
   CENTRAL ACCESS ENFORCEMENT
   =========================================================
   Keeps the existing feature files unchanged while enforcing
   the permissions already defined above.

   IMPORTANT:
   This is frontend enforcement. The Apps Script backend must
   still validate authorization for production security.
   ========================================================= */




function guardBusinessModal() {

  const original = window.openBusinessModal;

  if (
    typeof original !== "function" ||
    original.__ledgerAccessGuarded
  ) {
    return;
  }

  const guarded = function (business = null, ...rest) {

    const permission = business
      ? "business.manage"
      : "business.add";

    if (!hasAccess(permission)) {
      showAccessDenied(
        business
          ? "You do not have permission to edit businesses."
          : "You do not have permission to add businesses."
      );
      return;
    }

    return original.call(this, business, ...rest);
  };

  guarded.__ledgerAccessGuarded = true;
  guarded.__ledgerOriginal = original;

  window.openBusinessModal = guarded;
}


function setPermissionVisibility(selector, permission) {

  document
    .querySelectorAll(selector)
    .forEach(element => {

      if (hasAccess(permission)) {
        element.classList.remove("access-permission-hidden");
      }
      else {
        element.classList.add("access-permission-hidden");
      }

    });
}


function applyPermissionVisibility() {

  setPermissionVisibility(
    '#addBusinessBtn, [onclick^="openBusinessModal()"]',
    "business.add"
  );

  setPermissionVisibility(
    '#manageBusinessesBtn, [onclick^="openBusinessManager()"]',
    "business.manage"
  );

  setPermissionVisibility(
    '#customersMenuBtn, [onclick^="openCustomers()"]',
    "customers.view"
  );

  setPermissionVisibility(
    '#cashbookMenuBtn, [onclick^="openCashbook()"]',
    "cashbook.view"
  );

  setPermissionVisibility(
    '#dashboardMenuBtn, [onclick^="openDashboard()"]',
    "dashboard.view"
  );

  setPermissionVisibility(
    '#usersAccessMenuBtn',
    "users.manage"
  );

  setPermissionVisibility(
    '[onclick^="openAddCustomer("]',
    "customers.add"
  );

  setPermissionVisibility(
    '[onclick^="openTxn(\'gave\')"], [onclick^="openTxn(\'got\')"]',
    "transactions.add"
  );

  setPermissionVisibility(
    '[onclick^="editTxn("]',
    "transactions.edit"
  );

  setPermissionVisibility(
    '[onclick*="deleteTxn("]',
    "transactions.delete"
  );

  setPermissionVisibility(
    '[onclick^="openCashEntryModal("]',
    "cashbook.add"
  );

  setPermissionVisibility(
    '[onclick^="editCashTxn("]',
    "cashbook.edit"
  );

  setPermissionVisibility(
    '[onclick*="deleteCashTxn("]',
    "cashbook.delete"
  );

  setPermissionVisibility(
    '[onclick^="downloadPDF("], [onclick^="exportExcel("], [onclick^="exportCashbookStatementExcel("], [onclick^="exportCashbookReportsExcel("]',
    "reports.export"
  );
}


function installAccessGuards() {

  const guards = [
    ["openCustomers", "customers.view", "You do not have permission to view customers."],
    ["openAddCustomer", "customers.add", "You do not have permission to add customers."],
    ["saveCustomer", "customers.add", "You do not have permission to add customers."],
    ["deleteSelectedCustomers", "customers.delete", "You do not have permission to delete customers."],

    ["selectCustomer", "transactions.view", "You do not have permission to view customer transactions."],
    ["openTxn", "transactions.add", "You do not have permission to add transactions."],
    ["saveTxn", "transactions.add", "You do not have permission to add transactions."],
    ["editTxn", "transactions.edit", "You do not have permission to edit transactions."],
    ["deleteTxn", "transactions.delete", "You do not have permission to delete transactions."],
    ["deleteSelected", "transactions.delete", "You do not have permission to delete transactions."],

    ["openCashbook", "cashbook.view", "You do not have permission to view Cashbook."],
    ["openCashEntryModal", "cashbook.add", "You do not have permission to add Cashbook entries."],
    ["editCashTxn", "cashbook.edit", "You do not have permission to edit Cashbook entries."],
    ["deleteCashTxn", "cashbook.delete", "You do not have permission to delete Cashbook entries."],
    ["deleteSelectedCash", "cashbook.delete", "You do not have permission to delete Cashbook entries."],
    ["openAddAccount", "cashbook.add", "You do not have permission to add Cashbook accounts."],
    ["editAccount", "cashbook.edit", "You do not have permission to edit Cashbook accounts."],
    ["deleteAccount", "cashbook.delete", "You do not have permission to delete Cashbook accounts."],
    ["deleteSelectedCashAccounts", "cashbook.delete", "You do not have permission to delete Cashbook accounts."],

    ["openDashboard", "dashboard.view", "You do not have permission to view Dashboard."],
    ["openReportPanel", "reports.view", "You do not have permission to view reports."],
    ["downloadPDF", "reports.export", "You do not have permission to export reports."],
    ["exportExcel", "reports.export", "You do not have permission to export reports."],
    ["exportCashbookStatementExcel", "reports.export", "You do not have permission to export reports."],
    ["exportCashbookReportsExcel", "reports.export", "You do not have permission to export reports."],

    ["openBusinessManager", "business.manage", "You do not have permission to manage businesses."],
    ["openUsersAccess", "users.manage", "You do not have permission to manage users."]
  ];

  guards.forEach(([name, permission, message]) => {
    guardGlobalFunction(name, permission, message);
  });

  guardBusinessModal();
  applyPermissionVisibility();
}


let accessVisibilityObserver = null;

function startAccessVisibilityObserver() {

  if (accessVisibilityObserver) return;

  accessVisibilityObserver = new MutationObserver(() => {
    applyPermissionVisibility();
  });

  accessVisibilityObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );
}


document.addEventListener(
  "DOMContentLoaded",
  () => {

    installAccessGuards();
    startAccessVisibilityObserver();

  }
);

/* =========================================================
   ACCESS ENFORCEMENT - COMPLETE FIX
   ========================================================= */

function ledgerAccessDenied(message) {

  const text =
    message ||
    "You do not have permission to perform this action.";

  if (typeof showToast === "function") {
    showToast(text, "error");
  } else {
    void window.ledgerNotice(text, "Access denied");
  }

}


/* ---------------------------------------------------------
   FUNCTION GUARD
   --------------------------------------------------------- */

function protectLedgerFunction(
  functionName,
  permission,
  message
) {

  const original =
    window[functionName];

  if (
    typeof original !== "function" ||
    original.__ledgerPermissionProtected
  ) {
    return;
  }


  const protectedFunction =
    function (...args) {

      if (!hasAccess(permission)) {

        ledgerAccessDenied(
          message ||
          "You do not have permission to perform this action."
        );

        return;
      }

      return original.apply(
        this,
        args
      );
    };


  protectedFunction.__ledgerPermissionProtected =
    true;


  window[functionName] =
    protectedFunction;

}


/* ---------------------------------------------------------
   INSTALL ALL PERMISSION GUARDS
   --------------------------------------------------------- */

function installLedgerPermissionGuards() {


  /* =========================
     CUSTOMERS
     ========================= */

  protectLedgerFunction(
    "openCustomers",
    "customers.view",
    "You do not have permission to view customers."
  );

  protectLedgerFunction(
    "openAddCustomer",
    "customers.add",
    "You do not have permission to add customers."
  );

  protectLedgerFunction(
    "saveCustomer",
    "customers.add",
    "You do not have permission to add customers."
  );


  /* CUSTOMER EDIT */

  protectLedgerFunction(
    "editCustomer",
    "customers.edit",
    "You do not have permission to edit customers."
  );

  protectLedgerFunction(
    "updateCustomer",
    "customers.edit",
    "You do not have permission to edit customers."
  );

  protectLedgerFunction(
    "saveCustomerExtra",
    "customers.edit",
    "You do not have permission to edit customers."
  );


  /* CUSTOMER DELETE */

  protectLedgerFunction(
    "confirmDeleteCustomer",
    "customers.delete",
    "You do not have permission to delete customers."
  );

  protectLedgerFunction(
    "deleteCustomer",
    "customers.delete",
    "You do not have permission to delete customers."
  );

  protectLedgerFunction(
    "deleteSelectedCustomers",
    "customers.delete",
    "You do not have permission to delete customers."
  );


  /* =========================
     TRANSACTIONS
     ========================= */

  protectLedgerFunction(
    "selectCustomer",
    "transactions.view",
    "You do not have permission to view transactions."
  );

  protectLedgerFunction(
    "openTxn",
    "transactions.add",
    "You do not have permission to add transactions."
  );

  protectLedgerFunction(
    "saveTxn",
    "transactions.add",
    "You do not have permission to add transactions."
  );

  protectLedgerFunction(
    "editTxn",
    "transactions.edit",
    "You do not have permission to edit transactions."
  );

  protectLedgerFunction(
    "updateTxn",
    "transactions.edit",
    "You do not have permission to edit transactions."
  );

  protectLedgerFunction(
    "deleteTxn",
    "transactions.delete",
    "You do not have permission to delete transactions."
  );

  protectLedgerFunction(
    "deleteSelected",
    "transactions.delete",
    "You do not have permission to delete transactions."
  );


  /* =========================
     CASHBOOK
     ========================= */

  protectLedgerFunction(
    "openCashbook",
    "cashbook.view",
    "You do not have permission to view Cashbook."
  );

  protectLedgerFunction(
    "openCashEntryModal",
    "cashbook.add",
    "You do not have permission to add Cashbook entries."
  );

  protectLedgerFunction(
    "editCashTxn",
    "cashbook.edit",
    "You do not have permission to edit Cashbook entries."
  );

  protectLedgerFunction(
    "deleteCashTxn",
    "cashbook.delete",
    "You do not have permission to delete Cashbook entries."
  );

  protectLedgerFunction(
    "deleteSelectedCash",
    "cashbook.delete",
    "You do not have permission to delete Cashbook entries."
  );

  protectLedgerFunction(
    "deleteSelectedCashAccounts",
    "cashbook.delete",
    "You do not have permission to delete Cashbook accounts."
  );


  /* =========================
     DASHBOARD
     ========================= */

  protectLedgerFunction(
    "openDashboard",
    "dashboard.view",
    "You do not have permission to view Dashboard."
  );


  /* =========================
     REPORTS
     ========================= */

  protectLedgerFunction(
    "openReportPanel",
    "reports.view",
    "You do not have permission to view reports."
  );

  protectLedgerFunction(
    "downloadPDF",
    "reports.export",
    "You do not have permission to export reports."
  );

  protectLedgerFunction(
    "exportExcel",
    "reports.export",
    "You do not have permission to export reports."
  );

  protectLedgerFunction(
    "exportCashbookStatementExcel",
    "reports.export",
    "You do not have permission to export reports."
  );

  protectLedgerFunction(
    "exportCashbookReportsExcel",
    "reports.export",
    "You do not have permission to export reports."
  );


  /* =========================
     BUSINESS
     ========================= */

  protectLedgerFunction(
    "openBusinessManager",
    "business.manage",
    "You do not have permission to manage businesses."
  );


  /* =========================
     USER MANAGEMENT
     ========================= */

  protectLedgerFunction(
    "openUsersAccess",
    "users.manage",
    "You do not have permission to manage users."
  );

}


/* ---------------------------------------------------------
   START AFTER ALL DEFERRED JS FILES HAVE LOADED
   --------------------------------------------------------- */

document.addEventListener(
  "DOMContentLoaded",
  () => {

    /*
     * auth.js loads before several feature files.
     * DOMContentLoaded runs after all deferred scripts,
     * therefore their global functions are available here.
     */

    installLedgerPermissionGuards();

  }
);

/* =========================================================
   GLOBAL EXPORTS
   ========================================================= */

window.logoutUser =
  logoutUser;

window.hasAccess =
  hasAccess;

window.getLoggedInUsername =
  getLoggedInUsername;

window.getLoggedInRole =
  getLoggedInRole;

window.getLoggedInAccess =
  getLoggedInAccess;

window.openUsersAccess =
  openUsersAccess;

window.closeUsersAccess =
  closeUsersAccess;

window.newAccessUser =
  newAccessUser;

window.editAccessUser =
  editAccessUser;

window.saveAccessEditor =
  saveAccessEditor;

window.deleteAccessUser =
  deleteAccessUser;

window.showAccessEmptyState =
  showAccessEmptyState;