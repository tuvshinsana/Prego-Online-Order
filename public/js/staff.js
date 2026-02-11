(() => {
  const loginForm = document.getElementById("staff-login-form");
  const logoutBtn = document.getElementById("staff-logout-btn");

  // --- Login page ---
  if (loginForm) {
    const userInput = document.getElementById("staff-username");
    const passInput = document.getElementById("staff-password");
    const errEl = document.getElementById("staff-login-error");

    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      errEl.textContent = "";

      fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: userInput.value.trim(),
          password: passInput.value,
        }),
      })
        .then((res) => {
          if (!res.ok) throw res;
          return res.json();
        })
        .then(() => {
          window.location.href = "/vendor";
        })
        .catch(async (res) => {
          let msg = "Login failed";
          try {
            const body = await res.json();
            msg = body.error || msg;
          } catch (_) {
            /* ignore */
          }
          errEl.textContent = msg;
        });
    });
    return;
  }

  // --- Dashboard page ---
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      fetch("/api/staff/logout", { method: "POST" }).finally(() => {
        window.location.href = "/staff/login";
      });
    });
  }

  const ordersBody = document.getElementById("staff-orders-body");
  const emptyEl = document.getElementById("staff-orders-empty");
  const detailEl = document.getElementById("staff-order-detail");
  const filterStatus = document.getElementById("filter-status");
  const filterDate = document.getElementById("filter-date");
  const filterStudent = document.getElementById("filter-student");
  const filterApplyBtn = document.getElementById("filter-apply-btn");
  let detailRequestSeq = 0;
  let selectedOrderId = "";

  if (!ordersBody) return;

  const nextStatusMap = {
    PENDING: "PAID",
    PAID: "READY",
    PREPARING: "READY",
    READY: "COMPLETED",
  };

  function displayOrderId(order) {
    return order?.studentId || (order?.orderId || "").replace(/^ORD[-_]?/i, "");
  }

  function handleUnauthorized(status) {
    if (status === 401) window.location.href = "/staff/login";
  }

  function formatDate(dt) {
    if (!dt) return "";
    const d = new Date(dt);
    return d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  }

  function dateKey(dt) {
    if (!dt) return "unknown";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "unknown";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatDateSeparator(dt) {
    if (!dt) return "Unknown day";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "Unknown day";
    return d.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function isPastDayKey(dayKeyValue) {
    if (!dayKeyValue || dayKeyValue === "unknown") return false;
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
    return dayKeyValue < todayKey;
  }

  function orderDayKey(order) {
    return dateKey(order.slotDate || order.createdAt);
  }

  function orderTimeKey(order) {
    return (order.slotStart || "99:99:99").slice(0, 8);
  }

  function formatSlot(order) {
    if (order.slotDate && order.slotStart) {
      const d = new Date(order.slotDate);
      const dateStr = d.toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const timeStr = (order.slotStart || "").slice(0, 5);
      return `${dateStr} ${timeStr}`;
    }
    return order.slotId || "";
  }

  function fetchOrders() {
    const params = new URLSearchParams();
    if (filterStatus.value) params.append("status", filterStatus.value);
    if (filterDate.value) params.append("date", filterDate.value);
    if (filterStudent.value) params.append("studentId", filterStudent.value);

    fetch("/api/staff/orders?" + params.toString())
      .then((res) => {
        if (!res.ok) {
          handleUnauthorized(res.status);
          throw new Error("Failed to load");
        }
        return res.json();
      })
      .then((orders) => {
        ordersBody.innerHTML = "";
        if (!orders || orders.length === 0) {
          emptyEl.style.display = "block";
          return;
        }
        emptyEl.style.display = "none";

        const now = new Date();
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(now.getDate()).padStart(2, "0")}`;

        orders.sort((a, b) => {
          const dayA = orderDayKey(a);
          const dayB = orderDayKey(b);
          const pastA = dayA < todayKey;
          const pastB = dayB < todayKey;

          // Keep today/future first, then past days.
          if (pastA !== pastB) return pastA ? 1 : -1;
          if (dayA !== dayB) {
            // Furthest day first for both upcoming and past sections.
            return dayB.localeCompare(dayA);
          }

          const timeA = orderTimeKey(a);
          const timeB = orderTimeKey(b);
          if (timeA !== timeB) return timeA.localeCompare(timeB);
          return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        });

        const grouped = [];
        orders.forEach((order) => {
          const currentDay = orderDayKey(order);
          const lastGroup = grouped[grouped.length - 1];
          if (!lastGroup || lastGroup.key !== currentDay) {
            grouped.push({
              key: currentDay,
              labelDate: order.slotDate || order.createdAt,
              items: [order],
            });
          } else {
            lastGroup.items.push(order);
          }
        });

        grouped.forEach((group, groupIndex) => {
          const divider = document.createElement("tr");
          divider.className = "order-date-separator";
          const groupId = `day-group-${groupIndex}`;
          const pastDay = isPastDayKey(group.key);
          divider.innerHTML = `
              <td colspan="7">
                <button type="button" class="day-toggle" data-target="${groupId}" aria-expanded="${pastDay ? "false" : "true"}">
                  ${formatDateSeparator(group.labelDate)} (${group.items.length})
                </button>
              </td>
            `;
          ordersBody.appendChild(divider);

          group.items.forEach((order) => {
            const tr = document.createElement("tr");
            tr.dataset.orderId = order.orderId;
            tr.dataset.dayGroup = groupId;
            if (pastDay) tr.classList.add("is-collapsed-row");

            tr.innerHTML = `
              <td>${displayOrderId(order)}</td>
              <td>${order.studentName || order.studentId || ""}</td>
              <td>${formatSlot(order)}</td>
              <td>${order.status}</td>
              <td>₱${Number(order.subtotal || 0).toFixed(2)}</td>
              <td>${formatDate(order.createdAt)}</td>
              <td></td>
            `;

            const actionTd = tr.lastElementChild;
            const next = nextStatusMap[order.status];
            if (next) {
              const btn = document.createElement("button");
              btn.textContent = `Mark ${next}`;
              btn.addEventListener("click", (e) => {
                e.stopPropagation();
                updateStatus(order.orderId, next);
              });
              actionTd.appendChild(btn);
            } else {
              actionTd.textContent = "-";
            }

            tr.addEventListener("click", () => {
              if (selectedOrderId === order.orderId) return;
              selectedOrderId = order.orderId;
              loadDetail(order.orderId);
            });
            ordersBody.appendChild(tr);
          });
        });

        ordersBody.querySelectorAll(".day-toggle").forEach((toggleBtn) => {
          toggleBtn.addEventListener("click", () => {
            const groupId = toggleBtn.dataset.target;
            const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
            const nextExpanded = !expanded;
            toggleBtn.setAttribute("aria-expanded", String(nextExpanded));

            ordersBody
              .querySelectorAll(`tr[data-day-group="${groupId}"]`)
              .forEach((row) => {
                row.classList.toggle("is-collapsed-row", !nextExpanded);
              });
          });
        });
      })
      .catch((err) => {
        console.error(err);
        emptyEl.style.display = "block";
        emptyEl.textContent = "Could not load orders.";
      });
  }

  function updateStatus(orderId, newStatus) {
    fetch("/api/staff/orders/" + encodeURIComponent(orderId), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newStatus }),
    })
      .then((res) => {
        if (!res.ok) {
          handleUnauthorized(res.status);
          return res.json().then((body) => {
            throw new Error(body.error || "Update failed");
          });
        }
        return res.json();
      })
      .then(() => fetchOrders())
      .catch((err) => alert(err.message));
  }

  function loadDetail(orderId) {
    if (!detailEl) return;
    const requestSeq = ++detailRequestSeq;
    const hasLoaded = detailEl.dataset.loaded === "true";

    if (!hasLoaded) {
      detailEl.textContent = "Loading...";
    }
    detailEl.classList.add("is-loading");
    detailEl.setAttribute("aria-busy", "true");

    fetch("/api/staff/orders/" + encodeURIComponent(orderId))
      .then((res) => {
        if (!res.ok) {
          handleUnauthorized(res.status);
          throw new Error("Failed to load");
        }
        return res.json();
      })
      .then((order) => {
        if (requestSeq !== detailRequestSeq) return;
        const list = document.createElement("div");
        list.innerHTML = `
          <h3>Food items</h3>
        `;
        const ul = document.createElement("ul");
        (order.items || []).forEach((it) => {
          const li = document.createElement("li");
          li.textContent = `${it.qty} × ${it.name} — ₱${Number(
            it.lineTotal || 0
          ).toFixed(2)}`;
          ul.appendChild(li);
        });
        list.appendChild(ul);
        detailEl.innerHTML = "";
        detailEl.appendChild(list);
        detailEl.dataset.loaded = "true";
      })
      .catch((err) => {
        if (requestSeq !== detailRequestSeq) return;
        console.error(err);
        detailEl.textContent = "Unable to load order detail.";
      })
      .finally(() => {
        if (requestSeq !== detailRequestSeq) return;
        detailEl.classList.remove("is-loading");
        detailEl.setAttribute("aria-busy", "false");
      });
  }

  if (filterApplyBtn) {
    filterApplyBtn.addEventListener("click", (e) => {
      e.preventDefault();
      fetchOrders();
    });
  }

  fetchOrders();
})();
