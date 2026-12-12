(function () {
  const POET_PASSCODE = "20102015";
  const PATCH_STORAGE_KEY = "vxr_book_story_30parts_v1";

  function getMergedStoryParts() {
    const baseParts = Array.isArray(window.VEXORIALS_DEFAULT_STORY)
      ? JSON.parse(JSON.stringify(window.VEXORIALS_DEFAULT_STORY))
      : [];

    const extraParts = Array.isArray(window.VEXORIALS_EXTRA_PARTS_21_30)
      ? JSON.parse(JSON.stringify(window.VEXORIALS_EXTRA_PARTS_21_30))
      : [];

    const combined = [...baseParts];
    extraParts.forEach((extra) => {
      const idx = combined.findIndex((item) => item.id === extra.id);
      if (idx >= 0) {
        combined[idx] = extra;
      } else {
        combined.push(extra);
      }
    });

    combined.sort((a, b) => a.id - b.id);
    return combined;
  }

  function loadPatchedParts() {
    const freshParts = getMergedStoryParts();
    try {
      const savedRaw = localStorage.getItem(PATCH_STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (Array.isArray(saved) && saved.length > 0) {
          // Merge saved lock/release/title/code/content edits onto fresh parts
          return freshParts.map((fresh) => {
            const match = saved.find((s) => s.id === fresh.id);
            return match ? { ...fresh, ...match } : fresh;
          });
        }
      }
    } catch (err) {
      console.warn("VXR Patch fallback to merged default parts:", err);
    }
    return freshParts;
  }

  function savePatchedParts(parts) {
    localStorage.setItem(PATCH_STORAGE_KEY, JSON.stringify(parts));
  }

  window.addEventListener("DOMContentLoaded", () => {
    let parts = loadPatchedParts();
    if (!parts.length) return;

    let activeId = parts[0].id;
    let pendingId = null;

    const $ = (id) => document.getElementById(id);

    const partsContainer = $("partsListContainer");
    const badgeEl = $("activePartBadge");
    const titleEl = $("activePartTitle");
    const readTimeEl = $("readingTimeBadge");
    const storyAreaEl = $("storyContentArea");

    function renderList() {
      if (!partsContainer) return;
      partsContainer.innerHTML = "";

      parts.forEach((part) => {
        const btn = document.createElement("button");
        btn.className = `part-item ${part.id === activeId ? "active" : ""}`;

        let icon = "📖";
        let status = "Unlocked";
        if (!part.released) {
          icon = "⏳";
          status = "Not Released";
        } else if (part.locked) {
          icon = "🔒";
          status = "Locked (Discord Code)";
        }

        btn.innerHTML = `
          <div>
            <span class="p-title">${part.title}</span>
            <span class="p-sub">${status} • ${part.readTime || "60 Mins"}</span>
          </div>
          <span>${icon}</span>
        `;

        btn.addEventListener("click", () => selectPart(part.id));
        partsContainer.appendChild(btn);
      });
    }

    function renderActive() {
      const part = parts.find((p) => p.id === activeId) || parts[0];
      if (!part) return;
      activeId = part.id;

      if (badgeEl) {
        badgeEl.textContent = `PART ${String(part.id).padStart(2, "0")} • ${
          part.locked ? "LOCKED" : "RELEASED & UNLOCKED"
        }`;
      }
      if (titleEl) titleEl.textContent = part.title;
      if (readTimeEl) readTimeEl.textContent = `⏱️ ${part.readTime || "60 Mins"}`;
      if (storyAreaEl) storyAreaEl.innerHTML = part.content;

      renderList();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openUnlockBox(part) {
      pendingId = part.id;
      if ($("unlockModalTitle")) {
        $("unlockModalTitle").textContent = !part.released
          ? `⏳ ${part.title}`
          : `🔒 Unlock ${part.title}`;
      }
      if ($("unlockModalDesc")) {
        $("unlockModalDesc").innerHTML = !part.released
          ? "Yeh part abhi <strong>Poet ! EREN !</strong> ne release nahi kiya hai, ya Vexorials Discord Server ke special release code se unlock karein."
          : "Is part ko unlock karne ke liye code dalein. Code aapko <strong>Vexorials ke Discord Server</strong> par milega!";
      }
      if ($("partCodeInput")) $("partCodeInput").value = "";
      if ($("unlockErrorMsg")) $("unlockErrorMsg").classList.add("hidden");
      if ($("unlockModal")) $("unlockModal").classList.remove("hidden");
    }

    function selectPart(id) {
      const part = parts.find((p) => p.id === id);
      if (!part) return;
      if (!part.released || part.locked) {
        openUnlockBox(part);
        return;
      }
      activeId = part.id;
      renderActive();
    }

    // Unlock button override
    const confirmUnlockBtn = $("confirmUnlockBtn");
    if (confirmUnlockBtn) {
      confirmUnlockBtn.onclick = () => {
        const part = parts.find((p) => p.id === pendingId);
        if (!part) return;
        const code = ($("partCodeInput")?.value || "").trim().toLowerCase();
        if (code === String(part.unlockCode || "").trim().toLowerCase()) {
          part.locked = false;
          part.released = true;
          savePatchedParts(parts);
          $("unlockModal")?.classList.add("hidden");
          activeId = part.id;
          renderActive();
        } else if ($("unlockErrorMsg")) {
          $("unlockErrorMsg").textContent =
            "❌ Galat code! Sahi code Vexorials ke Discord Server se lein.";
          $("unlockErrorMsg").classList.remove("hidden");
        }
      };
    }

    // Poet Panel Login override (20102015)
    const submitPoetLoginBtn = $("submitPoetLoginBtn");
    if (submitPoetLoginBtn) {
      submitPoetLoginBtn.onclick = () => {
        const entered = ($("poetPassInput")?.value || "").trim();
        if (entered === POET_PASSCODE) {
          $("poetLoginModal")?.classList.add("hidden");
          syncAdminDropdown();
          $("poetAdminModal")?.classList.remove("hidden");
        } else if ($("poetLoginError")) {
          $("poetLoginError").classList.remove("hidden");
        }
      };
    }

    function syncAdminDropdown() {
      const sel = $("adminPartSelect");
      if (!sel) return;
      const prevVal = Number(sel.value) || activeId || 1;
      sel.innerHTML = "";
      parts.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `Part ${p.id}: ${p.title} (${p.locked ? "Locked" : "Unlocked"})`;
        sel.appendChild(opt);
      });
      sel.value = String(prevVal);
      fillAdminEditor(Number(sel.value));
    }

    function fillAdminEditor(id) {
      const part = parts.find((p) => p.id === id) || parts[0];
      if (!part) return;
      if ($("adminPartTitleInput")) $("adminPartTitleInput").value = part.title;
      if ($("adminPartCodeInput")) $("adminPartCodeInput").value = part.unlockCode;
      if ($("adminReleasedCheck")) $("adminReleasedCheck").checked = Boolean(part.released);
      if ($("adminLockedCheck")) $("adminLockedCheck").checked = Boolean(part.locked);
      if ($("adminPartContentInput")) $("adminPartContentInput").value = part.content;
      if ($("adminSaveNotice")) $("adminSaveNotice").classList.add("hidden");
    }

    if ($("adminPartSelect")) {
      $("adminPartSelect").onchange = (e) => fillAdminEditor(Number(e.target.value));
    }

    if ($("savePartChangesBtn")) {
      $("savePartChangesBtn").onclick = () => {
        const id = Number($("adminPartSelect")?.value || 1);
        const part = parts.find((p) => p.id === id);
        if (!part) return;

        part.title = ($("adminPartTitleInput")?.value || "").trim() || part.title;
        part.unlockCode = ($("adminPartCodeInput")?.value || "").trim() || part.unlockCode;
        part.released = Boolean($("adminReleasedCheck")?.checked);
        part.locked = Boolean($("adminLockedCheck")?.checked);
        part.content = $("adminPartContentInput")?.value ?? part.content;

        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if (activeId === id && !part.locked && part.released) {
          renderActive();
        }
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("quickUnlockSelectedBtn")) {
      $("quickUnlockSelectedBtn").onclick = () => {
        const id = Number($("adminPartSelect")?.value || 1);
        const part = parts.find((p) => p.id === id);
        if (!part) return;
        part.released = true;
        part.locked = false;
        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("quickLockSelectedBtn")) {
      $("quickLockSelectedBtn").onclick = () => {
        const id = Number($("adminPartSelect")?.value || 1);
        const part = parts.find((p) => p.id === id);
        if (!part) return;
        part.locked = true;
        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("unlockAllPartsBtn")) {
      $("unlockAllPartsBtn").onclick = () => {
        parts.forEach((p) => {
          p.released = true;
          p.locked = false;
        });
        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("lockExceptOneBtn")) {
      $("lockExceptOneBtn").onclick = () => {
        parts.forEach((p) => {
          p.locked = p.id !== 1;
        });
        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("releaseAllPartsBtn")) {
      $("releaseAllPartsBtn").onclick = () => {
        parts.forEach((p) => {
          p.released = true;
        });
        savePatchedParts(parts);
        syncAdminDropdown();
        renderList();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    if ($("resetDefaultBtn")) {
      $("resetDefaultBtn").onclick = () => {
        localStorage.removeItem(PATCH_STORAGE_KEY);
        parts = getMergedStoryParts();
        activeId = parts[0]?.id || 1;
        syncAdminDropdown();
        renderActive();
        if ($("adminSaveNotice")) $("adminSaveNotice").classList.remove("hidden");
      };
    }

    renderActive();
  });
})();
        
