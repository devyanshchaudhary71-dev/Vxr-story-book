(function () {
  const COINS_KEY = "vxr_reader_coins_v1";
  const COMPLETED_PARTS_KEY = "vxr_completed_parts_v1";
  const PATCH_STORAGE_KEY = "vxr_book_story_30parts_v1";
  const UNLOCK_COST = 70;
  const FIRST_COMPLETE_REWARD = 60;
  const REPLAY_COMPLETE_REWARD = 10;

  function getCoins() {
    const val = Number(localStorage.getItem(COINS_KEY));
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
  }

  function setCoins(amount) {
    const clean = Math.max(0, Math.floor(Number(amount) || 0));
    localStorage.setItem(COINS_KEY, String(clean));
    updateCoinUI();
  }

  function getCompletedParts() {
    try {
      const raw = JSON.parse(localStorage.getItem(COMPLETED_PARTS_KEY) || "[]");
      return Array.isArray(raw) ? raw.map(Number) : [];
    } catch {
      return [];
    }
  }

  function saveCompletedParts(arr) {
    localStorage.setItem(COMPLETED_PARTS_KEY, JSON.stringify(arr));
  }

  function updateCoinUI() {
    const coins = getCoins();
    const badge = document.getElementById("vxrCoinBadge");
    if (badge) {
      badge.innerHTML = `🪙 Coins: <strong>${coins}</strong>`;
    }

    const coinUnlockBtn = document.getElementById("vxrUnlockWithCoinsBtn");
    if (coinUnlockBtn) {
      coinUnlockBtn.textContent = `🪙 Unlock (${UNLOCK_COST} Coins)`;
      coinUnlockBtn.disabled = coins < UNLOCK_COST;
      coinUnlockBtn.style.opacity = coins < UNLOCK_COST ? "0.55" : "1";
      coinUnlockBtn.style.cursor = coins < UNLOCK_COST ? "not-allowed" : "pointer";
    }
  }

  function injectCoinHeaderBadge() {
    const headerActions = document.querySelector(".header-actions");
    if (!headerActions || document.getElementById("vxrCoinBadge")) return;

    const pill = document.createElement("div");
    pill.id = "vxrCoinBadge";
    pill.className = "discord-pill";
    pill.innerHTML = `🪙 Coins: <strong>${getCoins()}</strong>`;
    headerActions.prepend(pill);
  }

  function injectCoinUnlockOption() {
    const unlockModal = document.getElementById("unlockModal");
    const confirmBtn = document.getElementById("confirmUnlockBtn");
    if (!unlockModal || !confirmBtn || document.getElementById("vxrUnlockWithCoinsBtn")) return;

    const infoNote = document.createElement("p");
    infoNote.id = "vxrCoinInfoNote";
    infoNote.className = "small-note";
    infoNote.style.marginTop = "4px";
    infoNote.innerHTML = `💡 Code nahi mila? <strong>${UNLOCK_COST} Coins</strong> se unlock karein. (First complete: <strong>+${FIRST_COMPLETE_REWARD}</strong>, Re-read complete: <strong>+${REPLAY_COMPLETE_REWARD}</strong>)`;

    const coinBtn = document.createElement("button");
    coinBtn.type = "button";
    coinBtn.id = "vxrUnlockWithCoinsBtn";
    coinBtn.className = "btn-soft";
    coinBtn.textContent = `🪙 Unlock (${UNLOCK_COST} Coins)`;

    confirmBtn.parentElement.insertAdjacentElement("beforebegin", infoNote);
    confirmBtn.insertAdjacentElement("beforebegin", coinBtn);

    coinBtn.addEventListener("click", () => {
      const currentCoins = getCoins();
      const errEl = document.getElementById("unlockErrorMsg");
      if (currentCoins < UNLOCK_COST) {
        if (errEl) {
          errEl.textContent = `❌ Aapke paas sirf ${currentCoins} coins hain. Next part unlock karne ke liye ${UNLOCK_COST} coins chahiye!`;
          errEl.classList.remove("hidden");
        }
        return;
      }

      const titleText = document.getElementById("unlockModalTitle")?.textContent || "";
      const match = titleText.match(/Part\s+(\d+)/i);
      const targetPartId = match ? Number(match[1]) : null;
      if (!targetPartId) return;

      setCoins(currentCoins - UNLOCK_COST);

      try {
        const saved = JSON.parse(localStorage.getItem(PATCH_STORAGE_KEY) || "null");
        if (Array.isArray(saved)) {
          const item = saved.find((p) => Number(p.id) === targetPartId);
          if (item) {
            item.released = true;
            item.locked = false;
            localStorage.setItem(PATCH_STORAGE_KEY, JSON.stringify(saved));
          }
        }
      } catch (e) {
        console.warn("Could not update saved part state:", e);
      }

      unlockModal.classList.add("hidden");
      location.reload();
    });
  }

  function hookCompleteButton() {
    const completeBtn = document.getElementById("completePartBtn");
    if (!completeBtn || completeBtn.dataset.vxrCoinBound) return;
    completeBtn.dataset.vxrCoinBound = "1";

    completeBtn.addEventListener("click", () => {
      const badgeText = document.getElementById("activePartBadge")?.textContent || "";
      const match = badgeText.match(/PART\s+(\d+)/i);
      const partId = match ? Number(match[1]) : 1;

      const completedList = getCompletedParts();
      const alreadyCompleted = completedList.includes(partId);
      const earned = alreadyCompleted ? REPLAY_COMPLETE_REWARD : FIRST_COMPLETE_REWARD;

      if (!alreadyCompleted) {
        completedList.push(partId);
        saveCompletedParts(completedList);
      }

      const newTotal = getCoins() + earned;
      setCoins(newTotal);

      setTimeout(() => {
        const subtext = document.getElementById("congratsSubtext");
        if (subtext) {
          const modeLabel = alreadyCompleted
            ? `Re-read reward: +${REPLAY_COMPLETE_REWARD} Coins`
            : `First-time completion reward: +${FIRST_COMPLETE_REWARD} Coins`;
          subtext.innerHTML = `${subtext.textContent}<br><strong>${modeLabel}!</strong> Total Coins: <strong>🪙 ${newTotal}</strong> (Next part unlock = <strong>${UNLOCK_COST} Coins</strong>).`;
        }
      }, 30);
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    injectCoinHeaderBadge();
    injectCoinUnlockOption();
    hookCompleteButton();
    updateCoinUI();
  });
})();
        
