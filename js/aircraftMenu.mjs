export const MENU_ACTION_NEW_AIRCRAFT = "__NEW__";

export function createAircraftMenuController({
  buttonEl,
  menuEl,
  itemsEl,
  onSelectAircraft,
  onNewAircraft,
  getAircraftLabel,
}) {
  buttonEl.addEventListener("click", () => {
    if (isOpen()) {
      close();
    } else {
      open();
    }
  });

  buttonEl.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open({ focusFirst: true });
    }
  });

  menuEl.addEventListener("click", (event) => {
    const item = event.target.closest("button[data-action]");
    if (!item) {
      return;
    }

    const action = item.dataset.action;
    if (action === "select") {
      onSelectAircraft(item.dataset.aircraft || null);
    } else if (action === MENU_ACTION_NEW_AIRCRAFT) {
      onNewAircraft();
    }
    close({ focusButton: true });
  });

  menuEl.addEventListener("keydown", (event) => {
    const buttons = getButtons();
    if (buttons.length === 0) {
      return;
    }

    const currentIndex = buttons.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close({ focusButton: true });
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % buttons.length;
      buttons[nextIndex].focus();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIndex = currentIndex < 0 ? buttons.length - 1 : (currentIndex - 1 + buttons.length) % buttons.length;
      buttons[prevIndex].focus();
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      buttons[0].focus();
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      buttons[buttons.length - 1].focus();
    }
  });

  document.addEventListener("click", (event) => {
    const insideMenu = event.target.closest(".aircraft-menu-wrap");
    if (insideMenu) {
      return;
    }
    close();
  });

  return {
    render(tails, currentAircraftContext, aircraftProfiles) {
      const current = currentAircraftContext;
      const others = tails.filter((tail) => tail !== current);
      itemsEl.textContent = "";

      if (current) {
        itemsEl.appendChild(createAircraftItem(current, true, aircraftProfiles, getAircraftLabel));
        itemsEl.appendChild(createSeparator());
      }

      for (const tail of others) {
        itemsEl.appendChild(createAircraftItem(tail, false, aircraftProfiles, getAircraftLabel));
      }

      if (tails.length > 0 && itemsEl.lastElementChild?.className !== "aircraft-menu-separator") {
        itemsEl.appendChild(createSeparator());
      }
      itemsEl.appendChild(createNewAircraftItem());
      buttonEl.textContent = current ? `Aircraft: ${current}` : "Aircraft:";
    },
    close,
    isOpen,
  };

  function getButtons() {
    return Array.from(menuEl.querySelectorAll("button[data-action]"));
  }

  function isOpen() {
    return !menuEl.classList.contains("hidden");
  }

  function open(options = {}) {
    const { focusFirst = false } = options;
    menuEl.classList.remove("hidden");
    buttonEl.setAttribute("aria-expanded", "true");
    if (focusFirst) {
      const buttons = getButtons();
      if (buttons.length > 0) {
        buttons[0].focus();
      }
    }
  }

  function close(options = {}) {
    const { focusButton = false } = options;
    menuEl.classList.add("hidden");
    buttonEl.setAttribute("aria-expanded", "false");
    if (focusButton) {
      buttonEl.focus();
    }
  }
}

function createAircraftItem(tail, isCurrent, aircraftProfiles, getAircraftLabel) {
  const item = document.createElement("button");
  item.type = "button";
  item.setAttribute("role", "menuitem");
  item.className = `aircraft-menu-item${isCurrent ? " active" : ""}`;
  item.dataset.action = "select";
  item.dataset.aircraft = tail;

  const main = document.createElement("span");
  main.className = "menu-aircraft-main";
  main.textContent = tail;
  item.appendChild(main);

  const descriptor = getAircraftLabel(aircraftProfiles[tail] || {});
  if (descriptor) {
    const meta = document.createElement("span");
    meta.className = "menu-aircraft-meta";
    meta.textContent = descriptor;
    item.appendChild(meta);
  }
  return item;
}

function createSeparator() {
  const separator = document.createElement("div");
  separator.className = "aircraft-menu-separator";
  return separator;
}

function createNewAircraftItem() {
  const item = document.createElement("button");
  item.type = "button";
  item.setAttribute("role", "menuitem");
  item.className = "aircraft-menu-item";
  item.dataset.action = MENU_ACTION_NEW_AIRCRAFT;

  const main = document.createElement("span");
  main.className = "menu-aircraft-main";
  main.textContent = "New aircraft";
  item.appendChild(main);
  return item;
}
