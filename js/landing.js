"use strict";

/*
    Скрипт лендинга — плавная прокрутка и инициализация темы.
*/
document.addEventListener("DOMContentLoaded", function () {
    Theme.init("themeButton");

    /*
        Плавная прокрутка по якорным ссылкам в меню.
    */
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener("click", function (event) {
            var targetId = link.getAttribute("href");

            if (targetId === "#") {
                return;
            }

            var target = document.querySelector(targetId);

            if (!target) {
                return;
            }

            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
});
