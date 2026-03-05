const actionManager = new Action();
function createSelector(config) {
  return new Selector(config);
}
function setActionItems(items) {
  actionManager.setItems(items);
}
function openAction() {
  actionManager.open();
}
function closeAction() {
  actionManager.close();
}
document.addEventListener("DOMContentLoaded", () => {
  shortcuts
    .add("ctrl+shift+h", () => shortcuts.showHelp(), {
      description: "Show keyboard shortcuts help",
      category: "help",
    })
    .add(
      "ctrl+shift+d",
      () => {
        const selector = createSelector({
          title: "Developer Tools",
          icon: "apps",
          description: "Quick development actions",
          summary: "Available dev tools",
          items: [
            {
              title: "Toggle Shortcuts",
              description: "Enable/disable all shortcuts",
              icon: "apps",
              action: () => {
                shortcuts.toggleAll();
                console.log(
                  "Shortcuts",
                  shortcuts.isEnabled ? "enabled" : "disabled",
                );
              },
            },
            {
              title: "Show Help",
              description: "Display all keyboard shortcuts",
              icon: "info_circle",
              action: () => shortcuts.showHelp(),
            },
          ],
          onSelect: (item) => {
            if (item.action) item.action();
            selector.destroy();
          },
        });
        document.body.appendChild(selector.element);
      },
      { description: "Open developer tools", category: "development" },
    );
  function buildActionItems() {
    const baseItems = [
      {
        title: "{{i18n.components.actions.change_language.title}}",
        description: "{{i18n.components.actions.change_language.description}}",
        icon: "{{i18n.components.actions.change_language.icon}}",
        hotkey: { icon: "command", key: "L" },
        data: { actionType: "language", category: "settings" },
        action: (itemConfig) => {
          const selector = createSelector({
            title: "Language",
            icon: "translate",
            description: "Change language",
            summary: "Available languages",
            datasets: { effect: "fadeIn" },
            items: (function generateLanguagesItems() {
              const langs =
                document.Translator && document.Translator.languages
                  ? document.Translator.languages
                  : {};
              return Object.entries(langs).map(([code, lang]) => ({
                title: lang.nativeName,
                description: lang.englishName,
                icon: lang.icon,
                data: { languageCode: code },
              }));
            })(),
            onSelect: (item) => {
              console.log(
                "Selected language:",
                item.title,
                "Code:",
                item.data.languageCode,
              );
              Translator.currentLanguage = item.data.languageCode;
              showPopup(
                "{{i18n.ui.language.changed_to}} " + item.title,
                "info",
                "translate",
              );
              selector.destroy();
            },
          });
          document.body.appendChild(selector.element);
        },
      },
      {
        title: "{{i18n.components.actions.contact.title}}",
        description: "{{i18n.components.actions.contact.description}}",
        icon: "{{i18n.components.actions.contact.icon}}",
        hotkey: { icon: "command", key: "M" },
        action: (itemConfig) => {
          createFullPageIframe("pages/contact", true);
        },
      },
      {
        title: "{{i18n.components.actions.replay_animations.title}}",
        description:
          "{{i18n.components.actions.replay_animations.description}}",
        icon: "{{i18n.components.actions.replay_animations.icon}}",
        action: () => {
          Effects.replayAll();
        },
      },
      {
        title: "Toyota",
        description: "Toyota.",
        icon: "directions_car",
        action: () => {
          createFullPageIframe(
            "",
            true,
          );
        },
      },
    ];
    if (
      typeof window !== "undefined" &&
      typeof window.toggleRealtimeCursors === "function"
    ) {
      const hidden =
        typeof window.isRealtimeCursorsHidden === "function"
          ? window.isRealtimeCursorsHidden()
          : false;
      baseItems.push({
        title: hidden ? "Show visitor cursors" : "Hide visitor cursors",
        description: hidden
          ? "Show realtime visitor cursors again"
          : "Hide realtime visitor cursors overlay",
        icon: hidden ? "eye" : "closed_eye",
        data: { actionType: "cursor-visibility", category: "settings" },
        action: () => {
          window.toggleRealtimeCursors();
          refreshActionItems();
        },
      });
    }
    return baseItems;
  }
  function refreshActionItems() {
    setActionItems(buildActionItems());
  }
  window.refreshActionItems = refreshActionItems;
  refreshActionItems();
  shortcuts.add(
    "ctrl+l",
    () => {
      const languageAction = actionManager.items.find(
        (item) => item.data?.actionType === "language",
      );
      if (languageAction) {
        languageAction.action(languageAction);
      }
    },
    { description: "Change language", category: "actions" },
  );
  shortcuts.add(
    "ctrl+g",
    () => {
      window.open("https://github.com/conmeobeo.dev", "_blank");
    },
    { description: "View source code", category: "actions" },
  );
  shortcuts.add(
    "ctrl+b",
    () => {
      deleteFullPageIframe();
    },
    { description: "Close full page", category: "actions" },
  );
  shortcuts.add(
    "ctrl+m",
    () => {
      createFullPageIframe("pages/contact");
    },
    { description: "Open contact page", category: "actions" },
  );
  actionManager.setDatasets({ effect: "slideUp, duration=0.2s" });
});
document.addEventListener("mousemove", (e) => {
  window.lastMouseEvent = e;
});
