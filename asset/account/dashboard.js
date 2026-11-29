console.log("✅ dashboard.js loaded");


/* ================= OPEN DASHBOARD ================= */
/* ================= OPEN DASHBOARD ================= */

async function openDashboard() {
  leaveLedgerUsersWorkspace();

  console.log("🔥 Dashboard clicked");


  /* ---------------------------------------------
     HIDE OTHER MAIN SECTIONS
  --------------------------------------------- */

  document
    .getElementById("customersSection")
    ?.classList.add("hidden");

  document
    .getElementById("cashbookSection")
    ?.classList.add("hidden");


  /* ---------------------------------------------
     SHOW DASHBOARD MIDDLE SECTION
  --------------------------------------------- */

  const dash =
    document.getElementById(
      "dashboardSection"
    );

  if (!dash) {

    console.error(
      "❌ dashboardSection not found"
    );

    return;
  }

  dash.classList.remove("hidden");


  /* ---------------------------------------------
     MOBILE
  --------------------------------------------- */

  if (
    window.innerWidth <= 768 &&
    typeof window.showMasterPanel === "function"
  ) {

    window.showMasterPanel();

  }


  /* ---------------------------------------------
     RENDER ONLY THE DASHBOARD MIDDLE PANEL

     IMPORTANT:
     We intentionally DO NOT call renderDashboard()
     here anymore.

     The full dashboard will open only when the new
     "Business Dashboard" button is clicked.
  --------------------------------------------- */

  await renderDashboardBusinessList();


  /* ---------------------------------------------
     DESKTOP / LAPTOP RIGHT PANEL PLACEHOLDER

     Do not automatically load the heavy dashboard.

     This also makes opening Dashboard faster because
     renderDashboard() performs several API requests.
  --------------------------------------------- */

  if (window.innerWidth > 768) {

    const rightPanel =
      document.getElementById(
        "rightPanel"
      );

    if (rightPanel) {

      rightPanel.innerHTML = `

        <div
          class="
            h-full
            flex
            items-center
            justify-center
            p-6
          "
        >

          <div
            class="
              max-w-sm
              text-center
            "
          >

            <div
              class="
                text-4xl
                mb-3
              "
            >
              📊
            </div>

            <div
              class="
                font-semibold
                text-gray-300
              "
            >
              Dashboard
            </div>

            <div
              class="
                text-xs
                text-gray-500
                mt-2
              "
            >
              Select Business Dashboard, Open, or Report
              from the Dashboard panel.
            </div>

          </div>

        </div>

      `;

    }

  }

}

/* =========================================================
   DASHBOARD - MIDDLE BUSINESS LIST
   ========================================================= */

async function renderDashboardBusinessList() {

  const container =
    document.getElementById(
      "dashboardContent"
    );

  if (!container) {

    console.error(
      "❌ dashboardContent not found"
    );

    return;

  }


  const businesses =
    Array.isArray(window.businesses)
      ? window.businesses
      : [];


  /*
   * HEADER / LOADING STATE
   */
  container.innerHTML = `

        <div
            class="
                flex
                flex-col
                h-full
                min-h-0
            "
        >

            <div
                class="
                    px-4
                    py-3
                    border-b
                    border-gray-800
                "
            >

                <div
                    class="
                        flex
                        items-center
                        justify-between
                        gap-3
                    "
                >

                    <div>

                        <div
                            class="
                                font-semibold
                                text-sm
                            "
                        >
                            📊 Dashboard
                        </div>

                        <div
                            class="
                                text-[11px]
                                text-gray-500
                                mt-1
                            "
                        >
                            Select a business
                        </div>

                    </div>


                    <div
                        class="
                            text-xs
                            text-gray-500
                        "
                    >
                        ${businesses.length}
                    </div>

                </div>

            </div>


            <!-- =========================================
                 BUSINESS DASHBOARD BUTTON
                 ========================================= -->

            <div
                class="
                    px-3
                    pt-3
                "
            >

                <button
                    id="openMainBusinessDashboardBtn"
                    type="button"
                    class="
                        w-full
                        flex
                        items-center
                        justify-center
                        gap-2
                        bg-indigo-600
                        hover:bg-indigo-500
                        active:bg-indigo-700
                        rounded-lg
                        px-3
                        py-2.5
                        text-sm
                        font-semibold
                        transition
                    "
                >
                    <span>
                        📊
                    </span>

                    <span>
                        Business Dashboard
                    </span>
                </button>

            </div>


            <div
                id="dashboardBusinessList"
                class="
                    flex-1
                    min-h-0
                    overflow-y-auto
                    p-3
                    space-y-2
                "
            >

                <div
                    class="
                        p-4
                        text-center
                        text-sm
                        text-gray-500
                    "
                >
                    Loading businesses...
                </div>

            </div>

        </div>

    `;


  const list =
    document.getElementById(
      "dashboardBusinessList"
    );


  /* ---------------------------------------------
     MAIN BUSINESS DASHBOARD BUTTON
  --------------------------------------------- */

  const dashboardButton =
    document.getElementById(
      "openMainBusinessDashboardBtn"
    );

  if (dashboardButton) {

    dashboardButton.addEventListener(
      "click",
      async () => {

        /*
         * Mobile must move from the middle/master
         * panel to the right/detail panel first.
         */
        if (
          window.innerWidth <= 768 &&
          typeof window.showDetailPanel === "function"
        ) {

          window.showDetailPanel();

        }


        /*
         * Existing dashboard renderer.
         *
         * No report calculation/API logic is being
         * duplicated or changed.
         */
        await renderDashboard();

      }
    );

  }


  if (!list) return;


  if (!businesses.length) {

    list.innerHTML = `

            <div
                class="
                    p-6
                    text-center
                    text-sm
                    text-gray-500
                "
            >
                No businesses found
            </div>

        `;

    return;

  }


  /*
   * Load account balances for middle-panel cards.
   *
   * Failure of one business must not stop others.
   */
  const results =
    await Promise.all(

      businesses.map(

        async business => {

          let balance = 0, available = false;

          try {

            const response =
              await apiGet(
                "getAccounts",
                {
                  business_id:
                    business.id
                }
              );


            if(!Array.isArray(response)&&!Array.isArray(response?.accounts)&&!Array.isArray(response?.data))throw Error(response?.message||'Account balances unavailable');
            const accounts = dashboardArray(response, "accounts");
            available = true;


            accounts.forEach(
              account => {

                balance +=
                  Number(
                    account.balance
                  ) || 0;

              }
            );

          }
          catch (err) {

            console.error(
              "[DASHBOARD BUSINESS LIST]",
              business.id,
              err
            );

          }


          return {
            business,
            balance,
            available
          };

        }

      )

    );


  /*
   * Render middle-panel business cards.
   */
  list.innerHTML =
    results
      .map(
        (result,index) => {

          const business =
            result.business;

          const id =
            String(
              business.id
            );

          const name =
            dashboardEscapeHtml(
              business.name ||
              "Business"
            );


          return `

                        <div
                            class="rs695-business-card"
                            data-stripe="${index%2}"
                        >

                            <!-- BUSINESS NAME / BALANCE -->

                            <div
                                class="
                                    flex
                                    items-start
                                    justify-between
                                    gap-3
                                "
                            >

                                <div
                                    class="
                                        min-w-0
                                    "
                                >

                                    <div
                                        class="
                                            font-semibold
                                            text-sm
                                            truncate
                                        "
                                    >
                                        <span class="rs695-dash-label">${dashboard695Icon('bank')}${name}</span>
                                    </div>


                                    <div
                                        class="
                                            text-[10px]
                                            text-gray-500
                                            mt-1
                                        "
                                    >
                                        Cashbook balance
                                    </div>

                                </div>


                                <div
                                    class="
                                        font-bold
                                        text-sm
                                        whitespace-nowrap
                                        ${result.balance >= 0
              ? "text-green-400"
              : "text-red-400"
            }
                                    "
                                >
                                    ${result.available?dashboardSignedMoney(result.balance):'Unavailable'}
                                </div>

                            </div>


                            <!-- ACTION BUTTONS -->

                            <div
                                class="
                                    grid
                                    grid-cols-2
                                    gap-2
                                    mt-3
                                "
                            >

                                <button
                                    type="button"
                                    onclick='selectBusinessFromDashboard(${JSON.stringify(id)})'
                                    class="
                                        bg-blue-600
                                        hover:bg-blue-500
                                        rounded-lg
                                        py-2
                                        text-xs
                                        font-medium
                                    "
                                >
                                    ${dashboard695Icon('wallet')} Open
                                </button>


                                <button
                                    type="button"
                                    onclick='openBusinessReport(${JSON.stringify(id)})'
                                    class="
                                        bg-purple-600
                                        hover:bg-purple-500
                                        rounded-lg
                                        py-2
                                        text-xs
                                        font-medium
                                    "
                                >
                                    ${dashboard695Icon('chart')} Report
                                </button>

                            </div>

                        </div>

                    `;

        }
      )
      .join("");

}

/* ================= RENDER DASHBOARD ================= */
/* =========================================================
   IMPROVED BUSINESS DASHBOARD
   ========================================================= */

async function renderDashboard() {

  /*
   * Dashboard detail must render in the RIGHT panel.
   */
  const container =
    document.getElementById(
      "rightPanel"
    );

  if (!container) {

    console.error(
      "❌ rightPanel not found"
    );

    return;

  }


  /*
   * Give rightPanel a clean dashboard shell.
   *
   * renderDashboard() will replace this after
   * the data has loaded.
   */
  container.innerHTML = `

        <div
            class="
                h-full
                flex
                items-center
                justify-center
                text-sm
                text-gray-500
            "
        >
            Loading dashboard...
        </div>

    `;


  const businesses =
    Array.isArray(window.businesses)
      ? window.businesses
      : [];


  if (!businesses.length) {

    container.innerHTML = `
            <div class="p-4 text-gray-400">
                No businesses
            </div>
        `;

    return;
  }


  showTinyLoader(
    "Loading dashboard..."
  );


  try {

    /*
     * Load each business independently.
     *
     * One business failing should not destroy
     * the complete dashboard.
     */
    const businessResults =
      await Promise.all(

        businesses.map(
          business =>
            loadDashboardBusinessData(
              business
            )
        )

      );


    /*
     * -------------------------------------------------
     * GLOBAL TOTALS
     * -------------------------------------------------
     */

    let receivables = 0;

    let payables = 0;

    let todayCollections = 0;

    let todayPayments = 0;

    let cashbookBalance = 0;

    let monthCashIn = 0;

    let monthCashOut = 0;


    let outstandingCustomers = [];

    let recentTransactions = [];


    businessResults.forEach(
      result => {

        receivables +=
          result.receivables;


        payables +=
          result.payables;


        todayCollections +=
          result.todayCollections;


        todayPayments +=
          result.todayPayments;


        cashbookBalance +=
          result.cashbookBalance;


        monthCashIn +=
          result.monthCashIn;


        monthCashOut +=
          result.monthCashOut;


        outstandingCustomers.push(
          ...result.outstandingCustomers
        );


        recentTransactions.push(
          ...result.recentTransactions
        );

      }
    );


    /*
     * Highest outstanding balances first.
     */
    outstandingCustomers.sort(
      (a, b) =>
        Number(b.balance || 0) -
        Number(a.balance || 0)
    );


    /*
     * Latest activity first.
     */
    recentTransactions.sort(
      (a, b) =>
        dashboardDateValue(b.date) -
        dashboardDateValue(a.date)
    );


    const priorityCustomers =
      outstandingCustomers.slice(
        0,
        5
      );


    const recent =
      recentTransactions.slice(
        0,
        8
      );


    const todayNet =
      todayCollections -
      todayPayments;


    const monthNet =
      monthCashIn -
      monthCashOut;


    /*
     * Net position here is deliberately simple:
     *
     * Cashbook + Receivables - Payables
     *
     * This is NOT being presented as full accounting
     * profit/net worth.
     */
    const netPosition =
      cashbookBalance +
      receivables -
      payables;


    /*
     * -------------------------------------------------
     * BUSINESS CARDS
     * -------------------------------------------------
     */




    /*
     * -------------------------------------------------
     * FINAL DASHBOARD
     * -------------------------------------------------
     */

    container.innerHTML = `

    <div
        class="
            rs-r4-dashboard-report h-full
            overflow-y-auto
            p-3
            md:p-4
        "
    >

        <div
            class="
                max-w-7xl
                mx-auto
                space-y-4
            "
        >

                <!-- =====================================
                     HEADER
                ====================================== -->

                <div
                    class="
                        flex
                        flex-wrap
                        items-center
                        justify-between
                        gap-3
                    "
                >

                    <div>

                        <div
                            class="
                                text-xl
                                font-bold
                            "
                        >
                            <span class="rs695-dash-label">${dashboard695Icon('chart')} Business Dashboard</span>
                        </div>

                        <div
                            class="
                                text-xs
                                text-gray-500
                                mt-1
                            "
                        >
                            Key balances and actions requiring attention
                        </div>

                    </div>


                    <button
                        type="button"
                        onclick="renderDashboard()"
                        class="
                            bg-gray-800
                            hover:bg-gray-700
                            border
                            border-gray-700
                            px-3
                            py-2
                            rounded-lg
                            text-xs
                        "
                    >
                        ↻ Refresh
                    </button>

                </div>


                <!-- =====================================
                     MAIN KPI
                ====================================== -->

                <div
                    class="
                        grid
                        grid-cols-2
                        xl:grid-cols-3
                        gap-3
                    "
                >

                    ${dashboardKpiCard(
      "Receivables",
      receivables,
      "text-red-400",
      "Customers owe you"
    )}


                    ${dashboardKpiCard(
      "Payables",
      payables,
      "text-orange-400",
      "You owe customers"
    )}


                    ${dashboardKpiCard(
      "Today's Collections",
      todayCollections,
      "text-green-400",
      "Customer money received today"
    )}


                    ${dashboardKpiCard(
      "Today's Payments",
      todayPayments,
      "text-red-400",
      "Cashbook money out today"
    )}


                    ${dashboardKpiCard(
      "Cashbook Balance",
      cashbookBalance,
      cashbookBalance >= 0
        ? "text-green-400"
        : "text-red-400",
      "Across all cash accounts",
      true
    )}


                    ${dashboardKpiCard(
      "Net Position",
      netPosition,
      netPosition >= 0
        ? "text-green-400"
        : "text-red-400",
      "Cash + receivables - payables",
      true
    )}

                </div>


                <!-- =====================================
                     ACTION REQUIRED
                ====================================== -->

                <div
                    class="
                        bg-gray-900
                        border
                        border-gray-800
                        rounded-xl
                        overflow-hidden
                    "
                >

                    <div
                        class="
                            flex
                            items-center
                            justify-between
                            p-3
                            border-b
                            border-gray-800
                        "
                    >

                        <div>

                            <div class="font-semibold">
                                ⚠️ Collection Priority
                            </div>

                            <div
                                class="
                                    text-[11px]
                                    text-gray-500
                                    mt-1
                                "
                            >
                                Highest outstanding customer balances
                            </div>

                        </div>


                        <div
                            class="
                                text-xs
                                text-red-400
                                font-semibold
                            "
                        >
                            ${outstandingCustomers.length}
                            outstanding
                        </div>

                    </div>


                    <div>

                        ${priorityCustomers.length

        ? priorityCustomers
          .map(
            customer => `

                                            <div
                                                class="
                                                    rs-r4-report-row flex
                                                    items-center
                                                    justify-between
                                                    gap-3
                                                    p-3
                                                    border-b
                                                    border-gray-800
                                                    last:border-b-0
                                                "
                                            >

                                                <div
                                                    class="
                                                        min-w-0
                                                    "
                                                >

                                                    <div
                                                        class="
                                                            text-sm
                                                            font-medium
                                                            truncate
                                                        "
                                                    >
                                                        ${dashboardEscapeHtml(
              customer.name
            )}
                                                    </div>

                                                    <div
                                                        class="
                                                            text-[11px]
                                                            text-gray-500
                                                            truncate
                                                        "
                                                    >
                                                        ${dashboardEscapeHtml(
              customer.businessName
            )}
                                                    </div>

                                                </div>


                                                <div
                                                    class="
                                                        rs-r4-pill text-red-400
                                                        font-bold
                                                        whitespace-nowrap
                                                    "
                                                >
                                                    ₹${dashboardMoney(
              customer.balance
            )}
                                                </div>

                                            </div>

                                        `
          )
          .join("")

        : `

                                    <div
                                        class="
                                            p-5
                                            text-center
                                            text-sm
                                            text-gray-500
                                        "
                                    >
                                        No outstanding customer balances
                                    </div>

                                `
      }

                    </div>

                </div>


                <!-- =====================================
                     TODAY'S MOVEMENT
                ====================================== -->

                <div
                    class="
                        bg-gray-900
                        border
                        border-gray-800
                        rounded-xl
                        p-3
                    "
                >

                    <div
                        class="
                            font-semibold
                            mb-3
                        "
                    >
                        Today
                    </div>


                    <div
                        class="
                            grid
                            grid-cols-3
                            gap-2
                            text-center
                        "
                    >

                        <div
                            class="
                                bg-green-500/10
                                rounded-lg
                                p-3
                            "
                        >

                            <div
                                class="
                                    text-[11px]
                                    text-gray-500
                                "
                            >
                                Collections
                            </div>

                            <div
                                class="
                                    text-green-400
                                    font-bold
                                    mt-1
                                "
                            >
                                ₹${dashboardMoney(
        todayCollections
      )}
                            </div>

                        </div>


                        <div
                            class="
                                bg-red-500/10
                                rounded-lg
                                p-3
                            "
                        >

                            <div
                                class="
                                    text-[11px]
                                    text-gray-500
                                "
                            >
                                Payments
                            </div>

                            <div
                                class="
                                    text-red-400
                                    font-bold
                                    mt-1
                                "
                            >
                                ₹${dashboardMoney(
        todayPayments
      )}
                            </div>

                        </div>


                        <div
                            class="
                                bg-blue-500/10
                                rounded-lg
                                p-3
                            "
                        >

                            <div
                                class="
                                    text-[11px]
                                    text-gray-500
                                "
                            >
                                Net
                            </div>

                            <div
                                class="
                                    font-bold
                                    mt-1
                                    ${todayNet >= 0
        ? "text-green-400"
        : "text-red-400"
      }
                                "
                            >
                                ${dashboardSignedMoney(
        todayNet
      )}
                            </div>

                        </div>

                    </div>

                </div>


                <!-- =====================================
                     TWO COLUMN AREA
                ====================================== -->

                <div
                    class="
                        grid
                        grid-cols-1
                        xl:grid-cols-2
                        gap-4
                    "
                >

                    <!-- RECENT TRANSACTIONS -->

                    <div
                        class="
                            bg-gray-900
                            border
                            border-gray-800
                            rounded-xl
                            overflow-hidden
                        "
                    >

                        <div
                            class="
                                p-3
                                border-b
                                border-gray-800
                            "
                        >

                            <div class="font-semibold">
                                Recent Transactions
                            </div>

                            <div
                                class="
                                    text-[11px]
                                    text-gray-500
                                    mt-1
                                "
                            >
                                Latest customer and Cashbook activity
                            </div>

                        </div>


                        <div>

                            ${recent.length

        ? recent
          .map(
            txn =>
              dashboardRecentTxnHTML(
                txn
              )
          )
          .join("")

        : `

                                        <div
                                            class="
                                                p-5
                                                text-center
                                                text-sm
                                                text-gray-500
                                            "
                                        >
                                            No recent transactions
                                        </div>

                                    `
      }

                        </div>

                    </div>


                    <!-- MONTH MOVEMENT -->

                    <div
                        class="
                            bg-gray-900
                            border
                            border-gray-800
                            rounded-xl
                            p-3
                        "
                    >

                        <div class="font-semibold">
                            This Month
                        </div>

                        <div
                            class="
                                text-[11px]
                                text-gray-500
                                mt-1
                                mb-4
                            "
                        >
                            Cashbook movement
                        </div>


                        ${dashboardMovementRow(
        "Cash In",
        monthCashIn,
        "text-green-400"
      )}


                        ${dashboardMovementRow(
        "Cash Out",
        monthCashOut,
        "text-red-400"
      )}


                        <div
                            class="
                                border-t
                                border-gray-800
                                mt-2
                                pt-2
                            "
                        >

                            ${dashboardMovementRow(
        "Net Movement",
        monthNet,
        monthNet >= 0
          ? "text-green-400"
          : "text-red-400",
        true
      )}

                        </div>


                        <div
                            class="
                                mt-4
                                p-3
                                bg-black/20
                                rounded-lg
                                text-xs
                                text-gray-400
                            "
                        >

                            ${monthNet > 0

        ? `Cashbook inflow exceeds outflow by
                                       <span class="text-green-400 font-semibold">
                                           ₹${dashboardMoney(monthNet)}
                                       </span>
                                       this month.`

        : monthNet < 0

          ? `Cashbook outflow exceeds inflow by
                                           <span class="text-red-400 font-semibold">
                                               ₹${dashboardMoney(
            Math.abs(monthNet)
          )}
                                           </span>
                                           this month.`

          : `Cashbook inflow and outflow are equal this month.`
      }

                        </div>

                    </div>

                </div>


                


                <!-- =====================================
                     OVERDUE NOTICE
                ====================================== -->

                                <div
                    class="
                        text-[11px]
                        text-gray-500
                        p-3
                        border
                        border-gray-800
                        rounded-lg
                    "
                >
                    Overdue status is not calculated because the current
                    customer data does not provide a due date. Collection
                    Priority above is based on outstanding balance only.
                </div>

            </div>

        </div>

    </div>
`;

  }
  catch (err) {

    console.error(
      "[DASHBOARD]",
      err
    );


    if (
      !container.innerHTML.trim()
    ) {

      container.innerHTML = `

                <div
                    class="
                        p-4
                        text-red-400
                    "
                >
                    Unable to load dashboard
                </div>

            `;

    }


    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "Unable to refresh dashboard",
        "error"
      );

    }

  }
  finally {

    hideTinyLoader();

  }

}


/* ================= SIMPLE VIEW ================= */
async function selectBusinessFromDashboard(businessId) {

  const business =
    (window.businesses || [])
      .find(
        b =>
          String(b.id) ===
          String(businessId)
      );


  if (!business) {

    console.error(
      "Business not found:",
      businessId
    );

    if (
      typeof showToast ===
      "function"
    ) {

      showToast(
        "Business not found",
        "error"
      );

    }

    return;

  }


  const panel =
    document.getElementById(
      "rightPanel"
    );


  if (!panel) {

    console.error(
      "❌ rightPanel not found"
    );

    return;

  }


  /*
   * Mobile:
   * switch from middle/master panel
   * to right/detail panel.
   */
  if (
    window.innerWidth <= 768 &&
    typeof window.showDetailPanel === "function"
  ) {

    window.showDetailPanel();

  }

  panel.innerHTML = `
    <div class="flex flex-col h-full">

      <!-- HEADER -->
      <div class="p-3 border-b border-gray-800 flex items-center gap-2">

        <!-- MOBILE BACK -->
        <button onclick="mobileBack()" 
          class="md:hidden bg-gray-800 px-3 py-1 rounded text-sm">
          ← Back
        </button>

        <div class="font-semibold">
          ${dashboardEscapeHtml(business?.name || "Business")}
        </div>

      </div>

      <!-- BODY -->
      <div id="businessBody" class="rs-r4-dashboard-report flex-1 overflow-y-auto p-4 space-y-4">
        <div class="text-gray-500 text-sm">
    Loading business details...
</div>
      </div>

    </div>
  `;

  const body = document.getElementById("businessBody");

  try {

    const accRes = await apiGet("getAccounts", {
      business_id: businessId
    });

    let total = 0;
    let positive = 0;
    let negative = 0;

    let listHTML = "";
    if(!Array.isArray(accRes))throw Error(accRes?.message||'Unable to load accounts');
    if(!body.isConnected)return;
    accRes.forEach(a => {

      const bal = Number(a.balance) || 0;

      total += bal;

      if (bal > 0) positive += bal;
      else negative += Math.abs(bal);

      listHTML += `
        <button type="button" data-account-id="${dashboardEscapeHtml(String(a.id))}"
          class="rs-r4-report-row rs695-account-action flex justify-between border-b border-gray-800 py-2 cursor-pointer hover:bg-gray-800 px-2 rounded">

          <span>${dashboardEscapeHtml(a.name)}</span>

          <span class="rs-r4-pill ${bal >= 0 ? "rs-r4-teal text-green-400" : "rs-r4-rose text-red-400"}">
            ${dashboardSignedMoney(bal)}
          </span>

        </button>
      `;
    });

    body.innerHTML = `<div class="rs694-report rs695-business-detail"><div class="rs694-report-kpis">${[['Positive balances',positive,'up','teal'],['Negative balances',-negative,'down','rose'],['Net balance',total,'wallet','violet']].map(([label,v,ico,tint])=>`<div class="rs694-report-kpi" data-tone="${tint}" data-sign="${v<0?'negative':v>0?'positive':'neutral'}"><small>${dashboard695Icon(ico)}${label}</small><strong>${dashboardSignedMoney(v)}</strong><span>Recorded account balance</span></div>`).join('')}</div><section class="rs694-report-card"><h3>${dashboard695Icon('bank')}Account ledger</h3><p>Select an account to open its transaction history. These balances are not income or expenses.</p>${listHTML||'<p class="rs694-empty">No accounts</p>'}</section></div>`;
    body.querySelectorAll('.rs695-account-action').forEach(button=>button.addEventListener('click',async()=>{
      if(button.disabled)return;button.disabled=true;
      try{const account=accRes.find(x=>String(x.id)===button.dataset.accountId);if(!account)throw Error('Account unavailable');
        if(String(currentBusiness)!==String(businessId))await selectBusiness(businessId);
        if(String(currentBusiness)!==String(businessId))throw Error('Select the account business first.');
        if(typeof hasAccess==='function'&&!hasAccess('cashbook.view'))throw Error('Cashbook permission required.');
        const menu=document.getElementById('cashbookMenuBtn');if(menu&&typeof setActiveMenu==='function')setActiveMenu(menu);
        if(window.innerWidth<=768&&typeof window.mobileGo==='function')window.mobileGo('cashbook');else openCashbook();
        await openCashbookReport(account);
      }catch(e){showToast(e.message||'Unable to open account','error');}finally{button.disabled=false;}
    }));

  } catch (err) {
    console.error(err);
    body.innerHTML = `<div class="text-red-400">Error loading</div>`;
  }
}


/* ================= FULL REPORT ================= */
// R6.9.4 — distinct account balances and actual recorded cash flow.
function dashboard695Icon(name){const paths={wallet:'M3 6h16v14H3zM3 6V4h13v2m3 5h-6v5h6m-3-2h.01',up:'M3 18l7-7 4 4 7-9m-6 0h6v6',down:'M3 6l7 7 4-4 7 9m-6 0h6v-6',chart:'M3 3v18h18M7 16v-5m5 5V6m5 10V9',bank:'M3 10h18L12 3 3 10Zm2 3v6m7-6v6m7-6v6M3 21h18',users:'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 7 0 0 1 14 0v2m1-15a4 4 0 0 1 0 7m2 3a5 5 0 0 1 3 5',coins:'M12 5c5 0 8 1 8 3s-3 3-8 3-8-1-8-3 3-3 8-3Zm-8 3v5c0 2 3 3 8 3s8-1 8-3V8M4 13v5c0 2 3 3 8 3s8-1 8-3v-5'};return `<span class="rs695-dash-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.wallet}"/></svg></span>`;}
let dashboardReportGeneration=0;
async function openBusinessReport(businessId){
  const business=(window.businesses||[]).find(b=>String(b.id)===String(businessId));
  const panel=document.getElementById('rightPanel');
  if(!business||!panel){showToast('Business not found','error');return;}
  const generation=++dashboardReportGeneration, env=getEnv();
  if(window.innerWidth<=768&&typeof window.showDetailPanel==='function')window.showDetailPanel();
  if(window.__reportCharts){window.__reportCharts.forEach(c=>c.destroy());window.__reportCharts=[];}
  const esc=dashboardEscapeHtml, fmt=dashboardSignedMoney;
  panel.innerHTML=`<div class="flex flex-col h-full"><header class="rs694-report-header"><button onclick="mobileBack()" class="md:hidden bg-gray-800 px-3 py-1 rounded">← Back</button><div><small>BUSINESS REPORT · ${esc(env.toUpperCase())}</small><h2>${esc(business.name)}</h2><p>Account balances and recorded Cashbook movement</p></div></header><div id="reportBody" class="rs-r4-dashboard-report rs694-report flex-1 overflow-y-auto"><p>Loading report…</p></div></div>`;
  const host=document.getElementById('reportBody');
  const current=()=>generation===dashboardReportGeneration&&getEnv()===env&&host.isConnected;
  const tone=n=>n<0?'negative':n>0?'positive':'neutral';
  const kpi=(label,v,sub,icon,tint)=>`<div class="rs694-report-kpi" data-sign="${tone(v)}" data-tone="${tint}"><small>${dashboard695Icon(icon)}${esc(label)}</small><strong>${fmt(v)}</strong><span>${esc(sub)}</span></div>`;
  const bars=(rows)=>{if(!rows.length)return '<p class="rs694-empty">No recorded accounts.</p>';const max=Math.max(1,...rows.map(x=>Math.abs(x[1])));return rows.map(([n,v])=>`<div class="rs694-report-row"><div><span>${esc(n)}</span><strong data-sign="${tone(v)}">${fmt(v)}</strong></div><div class="rs694-report-track"><i data-sign="${tone(v)}" style="width:${Math.abs(v)/max*100}%"></i></div></div>`).join('');};
  try{
    const [acc,report]=await Promise.all([apiGet('getAccounts',{business_id:businessId}),apiPost({action:'opsReports',bid:businessId})]);
    if(!current())return;
    if(!Array.isArray(acc))throw Error(acc?.message||'Unable to load accounts');
    const accounts=acc.map(x=>[String(x.name||'Account'),Number(x.balance)||0]);
    const total=accounts.reduce((s,x)=>s+x[1],0),positive=accounts.reduce((s,x)=>s+Math.max(0,x[1]),0),negative=accounts.reduce((s,x)=>s+Math.min(0,x[1]),0);
    const months=report?.success&&Array.isArray(report.months)?report.months:[];
    const cashIn=months.reduce((s,x)=>s+(Number(x[1])||0),0),cashOut=months.reduce((s,x)=>s+(Number(x[2])||0),0);
    const validMovement=report?.success===true&&Array.isArray(report.months);
    const max=Math.max(1,...months.flatMap(x=>[Number(x[1])||0,Number(x[2])||0]));
    host.innerHTML=`<div class="rs694-report-kpis">${kpi('Net recorded balance',total,'Across all accounts','wallet','violet')}${kpi('Positive account balances',positive,'Sum of positive balances','up','teal')}${kpi('Negative account balances',negative,'Sum of negative balances','down','rose')}</div>
      <section class="rs694-report-card"><h3>${dashboard695Icon("chart")}Recorded monthly Cashbook movement</h3><p>Cash in and cash out are transaction flows, not profit or loss.</p>${validMovement?`<div class="rs694-report-flow"><span>Cash in <b data-sign="positive">${fmt(cashIn)}</b></span><span>Cash out <b data-sign="negative">${fmt(-cashOut)}</b></span><span>Net movement <b data-sign="${tone(cashIn-cashOut)}">${fmt(cashIn-cashOut)}</b></span></div>${months.length?`<div class="rs694-report-chart" role="group" aria-label="Monthly cash in and out">${months.map(([m,x,y])=>`<div class="rs694-report-month"><div class="rs694-report-bars"><i data-sign="positive" title="${esc(m)} Cash in ${fmt(x)}" style="height:${Math.max(0,Number(x)||0)/max*100}%"></i><i data-sign="negative" title="${esc(m)} Cash out ${fmt(y)}" style="height:${Math.max(0,Number(y)||0)/max*100}%"></i></div><small>${esc(m)}</small><span data-sign="positive">${fmt(x)}</span><span data-sign="negative">${fmt(-y)}</span></div>`).join('')}</div>`:'<p class="rs694-empty">No recorded movement.</p>'}`:`<p class="rs694-empty">${esc(report?.message||'Movement is unavailable. Account balances are shown separately.')}</p>`}</section>
      <section class="rs694-report-card"><h3>${dashboard695Icon("bank")}Account balance breakdown</h3><p>Relative size of each recorded balance.</p>${bars(accounts.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])))}</section>
      <section class="rs694-report-card"><h3>${dashboard695Icon("users")}Business balance comparison</h3><p>Available businesses ranked by recorded net account balance.</p><div id="rs694Comparison">Loading comparison…</div></section>`;
    const other=(window.businesses||[]).filter(x=>String(x.id)!==String(businessId));
    const results=await Promise.allSettled(other.map(b=>apiGet('getAccounts',{business_id:b.id})));
    if(!current())return;
    let unavailable=0;const comparison=[[business.name,total]];results.forEach((r,i)=>{if(r.status==='fulfilled'&&Array.isArray(r.value))comparison.push([other[i].name,r.value.reduce((s,a)=>s+(Number(a.balance)||0),0)]);else unavailable++;});
    host.querySelector('#rs694Comparison').innerHTML=bars(comparison.sort((a,b)=>b[1]-a[1]))+(unavailable?`<p class="rs694-empty">${unavailable} business report(s) unavailable; excluded from ranking.</p>`:'');
  }catch(e){if(current())host.innerHTML=`<p class="rs694-empty">${esc(e.message||'Unable to load report')}</p>`;}
}

/* =========================================================
   DASHBOARD HELPERS
   ========================================================= */


/* =========================================================
   MONEY
   ========================================================= */

function dashboardMoney(
  value
) {

  return (
    Number(value) || 0
  ).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  );

}


function dashboardSignedMoney(
  value
) {

  const amount =
    Number(value) || 0;


  if (
    amount < 0
  ) {

    return (
      `-₹${dashboardMoney(
        Math.abs(amount)
      )}`
    );

  }


  return (
    `₹${dashboardMoney(
      amount
    )}`
  );

}


/* =========================================================
   SAFE HTML
   ========================================================= */

function dashboardEscapeHtml(
  value
) {

  return String(
    value ?? ""
  )
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#039;"
    );

}


/* =========================================================
   SAFE DATE KEY
   ========================================================= */

function dashboardDateKey(
  value
) {

  if (!value) {
    return "";
  }


  const raw =
    String(value).trim();


  /*
   * Prefer YYYY-MM-DD directly.
   *
   * This avoids unnecessary timezone conversion.
   */
  const match =
    raw.match(
      /^(\d{4})-(\d{2})-(\d{2})/
    );


  if (match) {

    return (
      `${match[1]}-${match[2]}-${match[3]}`
    );

  }


  const date =
    new Date(value);


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {

    return "";

  }


  const year =
    date.getFullYear();


  const month =
    String(
      date.getMonth() + 1
    ).padStart(
      2,
      "0"
    );


  const day =
    String(
      date.getDate()
    ).padStart(
      2,
      "0"
    );


  return (
    `${year}-${month}-${day}`
  );

}


/* =========================================================
   DATE VALUE FOR SORTING
   ========================================================= */

function dashboardDateValue(
  value
) {

  if (!value) {
    return 0;
  }


  const parsed =
    new Date(value).getTime();


  if (
    Number.isFinite(parsed)
  ) {

    return parsed;

  }


  const key =
    dashboardDateKey(
      value
    );


  if (!key) {
    return 0;
  }


  return (
    new Date(
      `${key}T00:00:00`
    ).getTime()
  );

}


/* =========================================================
   DISPLAY DATE
   ========================================================= */

function dashboardDisplayDate(
  value
) {

  const key =
    dashboardDateKey(
      value
    );


  if (!key) {
    return "-";
  }


  const today =
    dashboardDateKey(
      new Date()
    );


  if (
    key === today
  ) {

    return "Today";

  }


  const parts =
    key.split("-");


  return (
    `${parts[2]}/${parts[1]}/${parts[0]}`
  );

}


/* =========================================================
   KPI CARD
   ========================================================= */

function dashboardKpiCard(
  title,
  amount,
  colorClass,
  subtitle,
  signed = false
) {

  const displayAmount =
    signed
      ? dashboardSignedMoney(
        amount
      )
      : `₹${dashboardMoney(
        Math.abs(
          Number(amount) || 0
        )
      )}`;


  const kpiIcon=({"Receivables":"users","Payables":"coins","Today's Collections":"up","Today's Payments":"down","Cashbook Balance":"wallet","Net Position":"chart"})[title]||"wallet";
  const tone = ({"Receivables":"rose","Payables":"amber","Today's Collections":"teal","Today's Payments":"rose","Cashbook Balance":"blue","Net Position":"violet"})[title] || "violet";

  return `

        <div
            class="
                rs-billing-kpi rs-tone-${tone}
                bg-gray-900
                border
                border-gray-800
                rounded-xl
                p-3
            "
        >

            <div
                class="
                    text-xs
                    text-gray-400
                "
            >
                <span class="rs695-dash-label">${dashboard695Icon(kpiIcon)}${dashboardEscapeHtml(title)}</span>
            </div>


            <div
                class="
                    ${colorClass}
                    text-xl
                    font-bold
                    mt-1
                "
            >
                ${displayAmount}
            </div>


            <div
                class="
                    text-[10px]
                    text-gray-600
                    mt-1
                "
            >
                ${dashboardEscapeHtml(
    subtitle
  )}
            </div>

        </div>

    `;

}


/* =========================================================
   MONTH MOVEMENT ROW
   ========================================================= */

function dashboardMovementRow(
  label,
  amount,
  colorClass,
  signed = false
) {

  return `

        <div
            class="
                rs-r4-report-row flex
                items-center
                justify-between
                gap-3
                py-2
            "
        >

            <span
                class="
                    text-sm
                    text-gray-400
                "
            >
                ${dashboardEscapeHtml(
    label
  )}
            </span>


            <span
                class="
                    rs-r4-pill ${colorClass}
                    font-bold
                "
            >
                ${signed
      ? dashboardSignedMoney(
        amount
      )
      : `₹${dashboardMoney(
        Math.abs(
          Number(amount) || 0
        )
      )}`
    }
            </span>

        </div>

    `;

}


/* =========================================================
   NORMALIZE API ARRAY
   ========================================================= */

function dashboardArray(
  response,
  possibleKey
) {

  if (
    Array.isArray(response)
  ) {

    return response;

  }


  if (
    response &&
    possibleKey &&
    Array.isArray(
      response[possibleKey]
    )
  ) {

    return response[possibleKey];

  }


  if (
    response &&
    Array.isArray(
      response.data
    )
  ) {

    return response.data;

  }


  return [];

}


/* =========================================================
   LOAD ONE BUSINESS
   ========================================================= */

async function loadDashboardBusinessData(
  business
) {

  const businessId =
    business.id;


  /*
   * Accounts and customers can be fetched together.
   */
  const [
    accountResponse,
    customerResponse
  ] =
    await Promise.all([

      apiGet(
        "getAccounts",
        {
          business_id:
            businessId
        }
      ),

      apiGet(
        "getCustomersWithBalance",
        {
          bid:
            businessId
        }
      )

    ]);


  const accounts =
    dashboardArray(
      accountResponse,
      "accounts"
    );


  const customers =
    dashboardArray(
      customerResponse,
      "customers"
    );


  /*
   * -------------------------------------------------
   * CUSTOMER BALANCES
   * -------------------------------------------------
   */

  let receivables = 0;

  let payables = 0;


  const outstandingCustomers = [];


  customers.forEach(
    customer => {

      const balance =
        Number(
          customer.balance
        ) || 0;


      if (
        balance > 0
      ) {

        receivables +=
          balance;


        outstandingCustomers.push({

          id:
            customer.id,

          name:
            customer.name ||
            "Customer",

          phone:
            customer.phone ||
            "",

          balance,

          businessId,

          businessName:
            business.name ||
            "Business"

        });

      } else if (
        balance < 0
      ) {

        payables +=
          Math.abs(
            balance
          );

      }

    }
  );


  /*
   * -------------------------------------------------
   * CASHBOOK BALANCE
   * -------------------------------------------------
   */

  let cashbookBalance = 0;


  accounts.forEach(
    account => {

      cashbookBalance +=
        Number(
          account.balance
        ) || 0;

    }
  );


  /*
   * -------------------------------------------------
   * LOAD CASHBOOK TRANSACTIONS
   * -------------------------------------------------
   */

  const cashResults =
    await Promise.all(

      accounts
        .filter(
          account =>
            account &&
            account.id != null
        )
        .map(
          async account => {

            try {

              const response =
                await apiGet(
                  "getCashbookByAccount",
                  {
                    account_id:
                      account.id
                  }
                );


              const rows =
                dashboardArray(
                  response
                );


              return rows.map(
                row =>
                  normalizeDashboardCashTxn(
                    row,
                    account,
                    business
                  )
              );

            }
            catch (err) {

              console.error(
                "[DASHBOARD CASHBOOK]",
                account.id,
                err
              );


              return [];

            }

          }
        )

    );


  const cashTransactions =
    cashResults.flat();


  /*
   * -------------------------------------------------
   * LOAD CUSTOMER TRANSACTIONS
   * -------------------------------------------------
   *
   * Required for accurate "Today's Collections".
   *
   * This uses the same existing customer transaction
   * API used by the customer ledger.
   */

  const customerTxnResults =
    await Promise.all(

      customers
        .filter(
          customer =>
            customer &&
            customer.id != null
        )
        .map(
          async customer => {

            try {

              const response =
                await apiGet(
                  "getCustomerTransactions",
                  {
                    bid:
                      businessId,

                    cid:
                      customer.id
                  }
                );


              const rows =
                dashboardArray(
                  response,
                  "transactions"
                );


              return rows.map(
                row =>
                  normalizeDashboardCustomerTxn(
                    row,
                    customer,
                    business
                  )
              );

            }
            catch (err) {

              console.error(
                "[DASHBOARD CUSTOMER TXN]",
                customer.id,
                err
              );


              return [];

            }

          }
        )

    );


  const customerTransactions =
    customerTxnResults.flat();


  /*
   * -------------------------------------------------
   * TODAY
   * -------------------------------------------------
   */

  const today =
    dashboardDateKey(
      new Date()
    );


  let todayCollections = 0;

  let todayPayments = 0;


  /*
   * Customer "got" means money collected
   * from the customer.
   */
  customerTransactions.forEach(
    txn => {

      if (
        dashboardDateKey(
          txn.date
        ) !== today
      ) {

        return;

      }


      if (
        txn.type === "got"
      ) {

        todayCollections +=
          Math.abs(
            Number(
              txn.amount
            ) || 0
          );

      }

    }
  );


  /*
   * Negative Cashbook amount = money out.
   */
  cashTransactions.forEach(
    txn => {

      if (
        dashboardDateKey(
          txn.date
        ) !== today
      ) {

        return;

      }


      const amount =
        Number(
          txn.amount
        ) || 0;


      if (
        amount < 0
      ) {

        todayPayments +=
          Math.abs(
            amount
          );

      }

    }
  );


  /*
   * -------------------------------------------------
   * MONTHLY CASHBOOK MOVEMENT
   * -------------------------------------------------
   */

  const now =
    new Date();


  const currentMonth =
    `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;


  let monthCashIn = 0;

  let monthCashOut = 0;


  cashTransactions.forEach(
    txn => {

      const date =
        dashboardDateKey(
          txn.date
        );


      if (
        !date ||
        !date.startsWith(
          currentMonth
        )
      ) {

        return;

      }


      const amount =
        Number(
          txn.amount
        ) || 0;


      if (
        amount > 0
      ) {

        monthCashIn +=
          amount;

      } else if (
        amount < 0
      ) {

        monthCashOut +=
          Math.abs(
            amount
          );

      }

    }
  );


  /*
   * -------------------------------------------------
   * RECENT ACTIVITY
   * -------------------------------------------------
   */

  const recentTransactions = [

    ...cashTransactions,

    ...customerTransactions

  ];


  return {

    business,

    receivables,

    payables,

    todayCollections,

    todayPayments,

    cashbookBalance,

    monthCashIn,

    monthCashOut,

    outstandingCustomers,

    recentTransactions

  };

}


/* =========================================================
   NORMALIZE CASHBOOK TRANSACTION
   ========================================================= */

function normalizeDashboardCashTxn(
  row,
  account,
  business
) {

  /*
   * Your Cashbook already supports array responses:
   *
   * row[0] = id
   * row[2] = account
   * row[3] = amount
   * row[4] = note
   * row[5] = mode
   * row[6] = date
   */

  if (
    Array.isArray(row)
  ) {

    const amount =
      Number(
        row[3]
      ) || 0;


    return {

      source:
        "cashbook",

      id:
        row[0],

      amount,

      note:
        row[4] ||
        "",

      mode:
        row[5] ||
        "",

      date:
        row[6],

      accountName:
        account.name ||
        "Cashbook",

      businessName:
        business.name ||
        "Business",

      title:
        account.name ||
        "Cashbook",

      type:
        amount >= 0
          ? "cash_in"
          : "cash_out"

    };

  }


  const amount =
    Number(
      row?.amount
    ) || 0;


  return {

    source:
      "cashbook",

    id:
      row?.id,

    amount,

    note:
      row?.note ||
      "",

    mode:
      row?.mode ||
      "",

    date:
      row?.date,

    accountName:
      account.name ||
      "Cashbook",

    businessName:
      business.name ||
      "Business",

    title:
      account.name ||
      "Cashbook",

    type:
      amount >= 0
        ? "cash_in"
        : "cash_out"

  };

}


/* =========================================================
   NORMALIZE CUSTOMER TRANSACTION
   ========================================================= */

function normalizeDashboardCustomerTxn(
  row,
  customer,
  business
) {

  /*
   * Customer ledger currently uses object
   * transactions containing:
   *
   * id
   * type
   * amount
   * note
   * date
   */

  return {

    source:
      "customer",

    id:
      row?.id,

    amount:
      Math.abs(
        Number(
          row?.amount
        ) || 0
      ),

    note:
      row?.note ||
      "",

    date:
      row?.date,

    type:
      row?.type ||
      "",

    customerName:
      customer.name ||
      "Customer",

    businessName:
      business.name ||
      "Business",

    title:
      customer.name ||
      "Customer"

  };

}


/* =========================================================
   RECENT TRANSACTION HTML
   ========================================================= */

function dashboardRecentTxnHTML(
  txn
) {

  const isCustomer =
    txn.source ===
    "customer";


  let positive = false;

  let label = "";

  let amount = 0;


  if (isCustomer) {

    /*
     * Customer:
     *
     * got  = collection / money received
     * gave = credit given
     */

    positive =
      txn.type ===
      "got";


    label =
      txn.type === "got"
        ? "Collection"
        : txn.type === "gave"
          ? "Credit Given"
          : "Customer Entry";


    amount =
      Math.abs(
        Number(
          txn.amount
        ) || 0
      );

  } else {

    const signedAmount =
      Number(
        txn.amount
      ) || 0;


    positive =
      signedAmount >= 0;


    label =
      positive
        ? "Cash In"
        : "Cash Out";


    amount =
      Math.abs(
        signedAmount
      );

  }


  const description =
    txn.note
      ? txn.note
      : label;


  return `

        <div
            class="
                rs-r4-report-row flex
                items-center
                justify-between
                gap-3
                p-3
                border-b
                border-gray-800
                last:border-b-0
            "
        >

            <div
                class="
                    min-w-0
                    flex-1
                "
            >

                <div
                    class="
                        flex
                        items-center
                        gap-2
                    "
                >

                    <span
                        class="
                            rs-r4-pill text-[10px]
                            ${isCustomer
      ? "text-purple-400"
      : "text-blue-400"
    }
                        "
                    >
                        ${isCustomer
      ? "CUSTOMER"
      : "CASHBOOK"
    }
                    </span>


                    <span
                        class="
                            text-[10px]
                            text-gray-600
                        "
                    >
                        ${dashboardDisplayDate(
      txn.date
    )}
                    </span>

                </div>


                <div
                    class="
                        text-sm
                        font-medium
                        truncate
                        mt-1
                    "
                >
                    ${dashboardEscapeHtml(
      txn.title
    )}
                </div>


                <div
                    class="
                        text-[11px]
                        text-gray-500
                        truncate
                    "
                >
                    ${dashboardEscapeHtml(
      description
    )}
                    ·
                    ${dashboardEscapeHtml(
      txn.businessName
    )}
                </div>

            </div>


            <div
                class="
                    rs-r4-pill whitespace-nowrap
                    font-bold
                    text-sm
                    ${positive
      ? "text-green-400"
      : "text-red-400"
    }
                "
            >

                ${positive
      ? "+"
      : "-"
    }₹${dashboardMoney(
      amount
    )}

            </div>

        </div>

    `;

}