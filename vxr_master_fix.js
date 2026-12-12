(function () {
  const POET_PASSCODE = "20102015";
  const STATE_KEY = "vxr_book_story_master_v1";
  const PATCH_KEY = "vxr_book_story_30parts_v1";
  const COINS_KEY = "vxr_reader_coins_v1";
  const COMPLETED_KEY = "vxr_completed_parts_v1";
  const UNLOCK_COST = 70;
  const FIRST_REWARD = 60;
  const REPLAY_REWARD = 10;

  const FALLBACK_PARTS = [
    {
      id: 1,
      title: "Part 1: Rain Over Itaewon & The Broken Oath",
      released: true,
      locked: false,
      unlockCode: "VXR-FREE-01",
      readTime: "75 Mins",
      content: `<h3>Act I — Midnight Sirens in Yongsan</h3>
<p>The rain in Seoul never fell gently when secrets were about to surface. Along the narrow, neon-lit alleys of Itaewon, water cascaded down rusted fire escapes and shattered across cracked asphalt like glass. Kang Tae-oh stood beneath the flickering awning of an abandoned watchmaker's shop, his black trench coat soaked through, his knuckles split and bleeding from a rooftop ambush twenty minutes earlier.</p>
<p>Tae-oh pressed his fingers against the silver pocket watch hidden inside his lapel. It had stopped at 11:47 PM three years ago—the exact minute his older brother, Prosecutor Kang Jin-woo, was pushed from the Han River bridge after uncovering a ledger linking Hanbit's chairman to illicit weapons trafficking.</p>
<div class="dialogue-box">"If you walk through those lobby doors tonight, Tae-oh, you won't come out as the boy who promised my brother he'd live a normal life," Han Seo-yeon said, her voice cracking as she gripped his bruised wrist.</div>
<h3>Act II — The Ambush in the Underground Parking Deck</h3>
<p>By 1:15 AM, the sub-basement B4 of Hanbit Tower smelled of wet concrete and ozone. Twelve mercenaries stepped out led by Baek Do-hyun. Tae-oh fought through the narrow parking deck with sharp strikes, throws, and raw endurance until the final guard fell.</p>
<h3>Act III — Tears on the Rooftop Helipad</h3>
<p>At the top of the tower, Seo-yeon finished decrypting the drive just as armed guards closed in. Tae-oh dropped in to shield her until police sirens echoed across Seoul at dawn.</p>`
    },
    {
      id: 2,
      title: "Part 2: Whispers Behind the Blue House",
      released: true,
      locked: true,
      unlockCode: "VXR-KR02-881",
      readTime: "72 Mins",
      content: `<h3>Act I — Bukchon Safe House</h3>
<p>In Bukchon Hanok Village, Seo-yeon tended to Tae-oh's shoulder wound and revealed the existence of <em>Project Lotus</em>.</p>
<h3>Act II — Noryangjin Fish Market</h3>
<p>Park Ji-hoon warned Tae-oh of a hostage trap involving his sister as an ambush erupted among the stalls. Tae-oh fought off six attackers in close quarters to keep everyone safe.</p>
<h3>Act III — St. Mary's Annex</h3>
<p>Seo-yeon disguised herself as a nurse to rescue Ji-hoon's sister while Tae-oh cleared the corridor, unlocking the next lead toward Incheon Port.</p>`
    }
  ];

  function collectParts() {
    const rawFromGlobals = [];
    if (Array.isArray(window.VEXORIALS_DEFAULT_STORY)) {
      rawFromGlobals.push(...window.VEXORIALS_DEFAULT_STORY);
    }
    if (Array.isArray(window.VEXORIALS_EXTRA_PARTS_21_30)) {
      rawFromGlobals.push(...window.VEXORIALS_EXTRA_PARTS_21_30);
    }

    const sourceList = rawFromGlobals.length > 0 ? rawFromGlobals : FALLBACK_PARTS;
    const byId = new Map();

    sourceList.forEach((p, idx) => {
      if (!p) return;
      const id = Number(p.id || idx + 1);
      byId.set(id, {
        id,
        title: String(p.title || `Part ${id}`),
        released: p.released !== undefined ? Boolean(p.released) : true,
        locked: p.locked !== undefined ? Boolean(p.locked) : id !== 1,
        unlockCode: String(p.unlockCode || `VXR-PART-${id}`),
        readTime: String(p.readTime || "75 Mins"),
        content: String(p.content || "<p>Chapter content coming soon.</p>")
      });
    });

    [PATCH_KEY, STATE_KEY].forEach((key) => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(saved)) {
          saved.forEach((item) => {
            if (!item) return;
            const id = Number(item.id);
            if (byId.has(id)) {
              byId.set(id, { ...byId.get(id), ...item, id });
            }
          });
        }
      } catch (_) {}
    });

    return Array.from(byId.values()).sort((a, b) => a.id - b.id);
  }

  function saveParts(list) {
    localStorage.setItem(STATE_KEY, JSON.stringify(list));
    localStorage.setItem(PATCH_KEY, JSON.stringify(list));
  }

  function getCoins() {
    const n = Number(localStorage.getItem(COINS_KEY));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  function setCoins(val) {
    const clean = Math.max(0, Math.floor(Number(val) || 0));
    localStorage.setItem(COINS_KEY, String(clean));
    refreshCoinBadges();
  }

  function getCompleted() {
    try {
      const arr = JSON.parse(localStorage.getItem(COMPLETED_KEY) || "[]");
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCompleted(arr) {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify(arr));
  }

  function refreshCoinBadges() {
    const coins = getCoins();
    const badge = document.getElementById("vxrCoinBadge");
    if (badge) badge.innerHTML = `🪙 Coins: <strong>${coins}</strong>`;

    const coinBtn = document.getElementById("vxrUnlockWithCoinsBtn");
    if (coinBtn) {
      coinBtn.textContent = `🪙 Unlock (${UNLOCK_COST} Coins)`;
      coinBtn.style.opacity = coins >= UNLOCK_COST ? "1" : "0.65";
    }
  }

  function ensureFallbackPoetModal(onMutate) {
    if (document.getElementById("vxrFallbackPoetModal")) return;

    const modal = document.createElement("div");
    modal.id = "vxrFallbackPoetModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:99999;background:rgba(12,3,8,0.86);align-items:center;justify-content:center;padding:16px;";

    modal.innerHTML = `
      <div style="width:100%;max-width:760px;max-height:88vh;overflow-y:auto;background:rgba(36,12,26,0.96);border:1.5px solid #ff8ec0;border-radius:18px;padding:20px;color:#fff5fa;box-shadow:0 14px 40px rgba(255,79,154,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid rgba(255,145,194,0.35);padding-bottom:10px;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:1.15rem;">👑 Poet Control Panel — !   EREN !</h3>
            <small style="color:#ffc2de;">Manage Lock / Unlock / Release / Codes / Story Content</small>
          </div>
          <button type="button" id="vxrFbClose" style="background:#ff5fa2;color:#fff;border:none;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer;">✕ Close</button>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <button type="button" id="vxrFbUnlockAll" style="background:#ff5fa2;color:#fff;border:none;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer;">🔓 Unlock All</button>
          <button type="button" id="vxrFbLock2Plus" style="background:rgba(255,179,212,0.18);color:#fff;border:1px solid #ff8ec0;border-radius:10px;padding:8px 12px;font-weight:600;cursor:pointer;">🔒 Lock Parts 2+</button>
          <button type="button" id="vxrFbReleaseAll" style="background:#e02875;color:#fff;border:none;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer;">🚀 Release All</button>
        </div>

        <label style="display:block;font-size:0.85rem;margin-bottom:4px;color:#ffc2de;">Select Part:</label>
        <select id="vxrFbSelect" style="width:100%;padding:9px 10px;border-radius:10px;background:#1a0712;color:#fff;border:1px solid #ff8ec0;margin-bottom:10px;"></select>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <div>
            <label style="display:block;font-size:0.82rem;margin-bottom:4px;color:#ffc2de;">Title:</label>
            <input type="text" id="vxrFbTitle" style="width:100%;padding:9px 10px;border-radius:10px;background:#1a0712;color:#fff;border:1px solid #ff8ec0;" />
          </div>
          <div>
            <label style="display:block;font-size:0.82rem;margin-bottom:4px;color:#ffc2de;">Unlock Code:</label>
            <input type="text" id="vxrFbCode" style="width:100%;padding:9px 10px;border-radius:10px;background:#1a0712;color:#fff;border:1px solid #ff8ec0;" />
          </div>
        </div>

        <div style="display:flex;gap:16px;margin-bottom:10px;font-size:0.88rem;">
          <label><input type="checkbox" id="vxrFbReleased" /> Released</label>
          <label><input type="checkbox" id="vxrFbLocked" /> Locked</label>
        </div>

        <label style="display:block;font-size:0.82rem;margin-bottom:4px;color:#ffc2de;">Story Content:</label>
        <textarea id="vxrFbContent" rows="6" style="width:100%;padding:9px 10px;border-radius:10px;background:#1a0712;color:#fff;border:1px solid #ff8ec0;margin-bottom:10px;"></textarea>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <button type="button" id="vxrFbSave" style="background:#ff5fa2;color:#fff;border:none;border-radius:10px;padding:9px 14px;font-weight:700;cursor:pointer;">💾 Save Changes</button>
          <button type="button" id="vxrFbUnlockOne" style="background:rgba(255,179,212,0.18);color:#fff;border:1px solid #ff8ec0;border-radius:10px;padding:9px 12px;font-weight:600;cursor:pointer;">🔓 Unlock Part</button>
          <button type="button" id="vxrFbLockOne" style="background:rgba(255,179,212,0.18);color:#fff;border:1px solid #ff8ec0;border-radius:10px;padding:9px 12px;font-weight:600;cursor:pointer;">🔒 Lock Part</button>
          <span id="vxrFbMsg" style="color:#8affc1;font-size:0.85rem;font-weight:700;"></span>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    function populateForm(targetId) {
      const list = collectParts();
      const sel = document.getElementById("vxrFbSelect");
      sel.innerHTML = "";
      list.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `Part ${p.id}: ${p.title} (${p.locked ? "Locked" : "Unlocked"})`;
        sel.appendChild(opt);
      });
      const id = Number(targetId || list[0]?.id || 1);
      sel.value = String(id);
      const cur = list.find((p) => p.id === id) || list[0];
      if (cur) {
        document.getElementById("vxrFbTitle").value = cur.title;
        document.getElementById("vxrFbCode").value = cur.unlockCode;
        document.getElementById("vxrFbReleased").checked = Boolean(cur.released);
        document.getElementById("vxrFbLocked").checked = Boolean(cur.locked);
        document.getElementById("vxrFbContent").value = cur.content;
      }
      document.getElementById("vxrFbMsg").textContent = "";
    }

    document.getElementById("vxrFbClose").onclick = () => {
      modal.style.display = "none";
    };

    document.getElementById("vxrFbSelect").onchange = (e) => {
      populateForm(Number(e.target.value));
    };

    document.getElementById("vxrFbSave").onclick = () => {
      const id = Number(document.getElementById("vxrFbSelect").value || 1);
      const list = collectParts();
      const item = list.find((p) => p.id === id);
      if (!item) return;
      item.title = document.getElementById("vxrFbTitle").value.trim() || item.title;
      item.unlockCode = document.getElementById("vxrFbCode").value.trim() || item.unlockCode;
      item.released = document.getElementById("vxrFbReleased").checked;
      item.locked = document.getElementById("vxrFbLocked").checked;
      item.content = document.getElementById("vxrFbContent").value;
      saveParts(list);
      populateForm(id);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ Saved!";
    };

    document.getElementById("vxrFbUnlockOne").onclick = () => {
      const id = Number(document.getElementById("vxrFbSelect").value || 1);
      const list = collectParts();
      const item = list.find((p) => p.id === id);
      if (!item) return;
      item.released = true;
      item.locked = false;
      saveParts(list);
      populateForm(id);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ Unlocked!";
    };

    document.getElementById("vxrFbLockOne").onclick = () => {
      const id = Number(document.getElementById("vxrFbSelect").value || 1);
      const list = collectParts();
      const item = list.find((p) => p.id === id);
      if (!item) return;
      item.locked = true;
      saveParts(list);
      populateForm(id);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ Locked!";
    };

    document.getElementById("vxrFbUnlockAll").onclick = () => {
      const list = collectParts().map((p) => ({ ...p, released: true, locked: false }));
      saveParts(list);
      populateForm(1);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ All unlocked!";
    };

    document.getElementById("vxrFbLock2Plus").onclick = () => {
      const list = collectParts().map((p) => ({ ...p, locked: p.id !== 1 }));
      saveParts(list);
      populateForm(1);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ Parts 2+ locked!";
    };

    document.getElementById("vxrFbReleaseAll").onclick = () => {
      const list = collectParts().map((p) => ({ ...p, released: true }));
      saveParts(list);
      populateForm(1);
      onMutate(list);
      document.getElementById("vxrFbMsg").textContent = "✅ All released!";
    };

    window.__vxrOpenPoetPanel = function (currentId) {
      populateForm(currentId || 1);
      modal.style.display = "flex";
    };
  }

  function boot() {
    const $ = (id) => document.getElementById(id);
    let parts = collectParts();
    let activeId = parts[0]?.id || 1;
    let pendingId = null;

    function renderSidebar() {
      const container = $("partsListContainer");
      if (!container) return;
      container.innerHTML = "";

      parts.forEach((part) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `part-item ${part.id === activeId ? "active" : ""}`;

        let icon = "📖";
        let status = "Unlocked";
        if (!part.released) {
          icon = "⏳";
          status = "Not Released";
        } else if (part.locked) {
          icon = "🔒";
          status = "Locked";
        }

        btn.innerHTML = `
          <div>
            <span class="p-title">${part.title}</span>
            <span class="p-sub">${status} • ${part.readTime}</span>
          </div>
          <span>${icon}</span>
        `;

        btn.addEventListener("click", (e) => {
          e.preventDefault();
          selectPart(part.id);
        });

        container.appendChild(btn);
      });
    }

    function renderReader() {
      const part = parts.find((p) => p.id === activeId) || parts[0];
      if (!part) return;
      activeId = part.id;

      if ($("activePartBadge")) {
        $("activePartBadge").textContent = `PART ${String(part.id).padStart(2, "0")} • ${
          part.locked ? "LOCKED" : "RELEASED & UNLOCKED"
        }`;
      }
      if ($("activePartTitle")) $("activePartTitle").textContent = part.title;
      if ($("readingTimeBadge")) $("readingTimeBadge").textContent = `⏱️ ${part.readTime}`;
      if ($("storyContentArea")) $("storyContentArea").innerHTML = part.content;

      renderSidebar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    ensureFallbackPoetModal((updatedList) => {
      parts = updatedList;
      renderSidebar();
      const cur = parts.find((p) => p.id === activeId);
      if (cur && cur.released && !cur.locked) renderReader();
    });

    function openUnlockModal(part) {
      pendingId = part.id;
      if ($("unlockModalTitle")) {
        $("unlockModalTitle").textContent = !part.released
          ? `⏳ ${part.title}`
          : `🔒 Unlock ${part.title}`;
      }
      if ($("unlockModalDesc")) {
        $("unlockModalDesc").innerHTML =
          "Code ke liye Discord join karein: <strong>https://discord.gg/3bZhh83kG</strong> — wahan <strong>ticket banayein</strong> aur <strong>EREN</strong> ya <strong>Vegeta</strong> ko ping karein!";
      }
      if ($("partCodeInput")) $("partCodeInput").value = "";
      $("unlockErrorMsg")?.classList.add("hidden");
      $("unlockModal")?.classList.remove("hidden");
      refreshCoinBadges();
    }

    function unlockPendingPart() {
      const part = parts.find((p) => p.id === pendingId);
      if (!part) return;
      part.released = true;
      part.locked = false;
      saveParts(parts);
      $("unlockModal")?.classList.add("hidden");
      activeId = part.id;
      renderReader();
    }

    function selectPart(id) {
      const part = parts.find((p) => p.id === id);
      if (!part) return;
      if (!part.released || part.locked) {
        openUnlockModal(part);
        return;
      }
      activeId = part.id;
      renderReader();
    }

    const headerActions = document.querySelector(".header-actions");
    if (headerActions && !$("vxrCoinBadge")) {
      const pill = document.createElement("div");
      pill.id = "vxrCoinBadge";
      pill.className = "discord-pill";
      pill.innerHTML = `🪙 Coins: <strong>${getCoins()}</strong>`;
      headerActions.prepend(pill);
    }

    const confirmBtn = $("confirmUnlockBtn");
    if (confirmBtn && !$("vxrUnlockWithCoinsBtn")) {
      const note = document.createElement("p");
      note.className = "small-note";
      note.innerHTML = `💡 Code ke liye Discord: <strong>https://discord.gg/3bZhh83kG</strong> (ticket bana kar <strong>EREN</strong> ya <strong>Vegeta</strong> ko ping karein) ya <strong>${UNLOCK_COST} Coins</strong> se unlock karein.`;

      const coinBtn = document.createElement("button");
      coinBtn.type = "button";
      coinBtn.id = "vxrUnlockWithCoinsBtn";
      coinBtn.className = "btn-soft";
      coinBtn.textContent = `🪙 Unlock (${UNLOCK_COST} Coins)`;

      confirmBtn.parentElement.insertAdjacentElement("beforebegin", note);
      confirmBtn.insertAdjacentElement("beforebegin", coinBtn);

      coinBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const current = getCoins();
        const errEl = $("unlockErrorMsg");
        if (current < UNLOCK_COST) {
          if (errEl) {
            errEl.textContent = `❌ Coins kam hain (${current}/${UNLOCK_COST}). Part complete karke coins earn karein!`;
            errEl.classList.remove("hidden");
          }
          return;
        }
        setCoins(current - UNLOCK_COST);
        unlockPendingPart();
      });
    }

    refreshCoinBadges();

    $("cancelUnlockBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      pendingId = null;
      $("unlockModal")?.classList.add("hidden");
    });

    confirmBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      const part = parts.find((p) => p.id === pendingId);
      if (!part) return;
      const entered = ($("partCodeInput")?.value || "").trim().toLowerCase();
      const expected = String(part.unlockCode || "").trim().toLowerCase();
      if (entered && entered === expected) {
        unlockPendingPart();
      } else if ($("unlockErrorMsg")) {
        $("unlockErrorMsg").textContent =
          "❌ Galat code! https://discord.gg/3bZhh83kG par ticket bana kar EREN ya Vegeta ko ping karein.";
        $("unlockErrorMsg").classList.remove("hidden");
      }
    });

    $("completePartBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      const part = parts.find((p) => p.id === activeId);
      const pid = part ? Number(part.id) : 1;
      const done = getCompleted();
      const isRepeat = done.includes(pid);
      const reward = isRepeat ? REPLAY_REWARD ? REPLAY_REWARD : FIRST_REWARD;

      if (!isRepeat) {
        done.push(pid);
        saveCompleted(done);
      }

      const totalCoins = getCoins() + reward;
      setCoins(totalCoins);

      if ($("congratsSubtext")) {
        $("congratsSubtext").innerHTML = `Aapne "<strong>${
          part ? part.title : "this part"
        }</strong>" complete kar liya hai!<br>${
          isRepeat ? "Re-read reward" : "First-time completion reward"
        }: <strong>+${reward} Coins</strong> | Total: <strong>🪙 ${totalCoins} Coins</strong>`;
      }
      $("congratsModal")?.classList.remove("hidden");
    });

    $("closeCongratsBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      $("congratsModal")?.classList.add("hidden");
    });

    $("openPoetAuthBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      if ($("poetPassInput")) $("poetPassInput").value = "";
      $("poetLoginError")?.classList.add("hidden");
      $("poetLoginModal")?.classList.remove("hidden");
    });

    $("cancelPoetLoginBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      $("poetLoginModal")?.classList.add("hidden");
    });

    $("submitPoetLoginBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      const code = ($("poetPassInput")?.value || "").trim();
      if (code === POET_PASSCODE) {
        $("poetLoginModal")?.classList.add("hidden");
        const nativeAdmin = $("poetAdminModal");
        if (nativeAdmin && nativeAdmin.querySelector("#adminPartSelect")) {
          nativeAdmin.classList.remove("hidden");
        } else if (typeof window.__vxrOpenPoetPanel === "function") {
          window.__vxrOpenPoetPanel(activeId);
        }
      } else {
        $("poetLoginError")?.classList.remove("hidden");
      }
    });

    $("closePoetAdminBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      $("poetAdminModal")?.classList.add("hidden");
    });

    renderReader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
        
