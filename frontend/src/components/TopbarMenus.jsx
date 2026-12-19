import { useEffect } from "react";

// The dashboard topbars share the same markup (#profileButton, #profilePanel,
// #notificationButton, #notificationPanel) but most never wired up their
// buttons. This one listener opens and closes those menus on every page,
// closes them on an outside click or Escape, and makes the topbar "Logout"
// links actually sign the user out.
function closeAll(except) {
  document
    .querySelectorAll("#profilePanel.show, #notificationPanel.show")
    .forEach((panel) => {
      if (panel !== except) panel.classList.remove("show");
    });
}

function TopbarMenus() {
  useEffect(() => {
    const onClick = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const logout = target.closest(".profile-logout, #profileLogout");
      if (logout) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        sessionStorage.removeItem("ventrixcarrosToken");
        sessionStorage.removeItem("ventrixcarrosUser");
        return;
      }

      const toggles = [
        ["#profileButton", "profilePanel"],
        ["#notificationButton", "notificationPanel"],
      ];

      for (const [buttonSelector, panelId] of toggles) {
        if (target.closest(buttonSelector)) {
          const panel = document.getElementById(panelId);
          if (!panel) return;
          closeAll(panel);
          panel.classList.toggle("show");
          return;
        }
      }

      if (!target.closest("#profilePanel, #notificationPanel")) closeAll();
    };

    const onKey = (event) => {
      if (event.key === "Escape") closeAll();
    };

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}

export default TopbarMenus;
