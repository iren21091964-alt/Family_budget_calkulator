"use strict";

/*
    Модуль переключения темы.
    Используется на лендинге и в приложении калькулятора.
*/
const Theme = {
    STORAGE_KEY: "familyBudgetTheme_v1",

    /*
        Ранняя установка темы — вызывается из <head> до загрузки CSS,
        чтобы не было «мигания» светлой темы.
    */
    applyEarly: function () {
        var savedTheme = localStorage.getItem(this.STORAGE_KEY);
        var systemPrefersDark =
            window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches;
        var theme = savedTheme || (systemPrefersDark ? "dark" : "light");

        if (theme === "dark") {
            document.documentElement.setAttribute("data-theme", "dark");
        }
    },

    /*
        Инициализация кнопки переключения темы на странице.
    */
    init: function (buttonId) {
        var button = document.getElementById(buttonId);

        if (!button) {
            return;
        }

        this.applySaved(button);
        button.addEventListener("click", this.toggle.bind(this, button));
    },

    applySaved: function (button) {
        var savedTheme = localStorage.getItem(this.STORAGE_KEY);
        var systemPrefersDark =
            window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches;
        var theme = savedTheme || (systemPrefersDark ? "dark" : "light");

        this.apply(theme, button);
    },

    toggle: function (button) {
        var currentTheme =
            document.documentElement.dataset.theme || "light";
        var nextTheme = currentTheme === "dark" ? "light" : "dark";

        this.apply(nextTheme, button);
        localStorage.setItem(this.STORAGE_KEY, nextTheme);
    },

    apply: function (theme, button) {
        document.documentElement.dataset.theme = theme;

        if (!button) {
            return;
        }

        if (theme === "dark") {
            button.textContent = "☀️";
            button.setAttribute("aria-label", "Переключить на светлую тему");
            button.setAttribute("data-tooltip", "Светлая тема");
            button.title = "Переключить на светлую тему";
        } else {
            button.textContent = "🌙";
            button.setAttribute("aria-label", "Переключить на тёмную тему");
            button.setAttribute("data-tooltip", "Тёмная тема");
            button.title = "Переключить на тёмную тему";
        }
    }
};
