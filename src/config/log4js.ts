import log4js from "log4js";

log4js.configure({
    appenders: {
        console: {
            type: "console",
            layout: {
                type: "pattern",
                pattern: "%d{yyyy-MM-dd hh:mm:ss} [%p] %c: %m",
            },
        },
        file: {
            type: "file",
            filename: "logs/app.log",
            maxLogSize: 10485760,
            backups: 5,
            layout: {
                type: "pattern",
                pattern: "%d{yyyy-MM-dd hh:mm:ss} [%p] %c: %m",
            },
        },
    },
    categories: {
        default: {
            appenders: ["console", "file"],
            level: "info",
        },
        WBService: {
            appenders: ["console", "file"],
            level: "info",
        },
        GoogleSheetsService: {
            appenders: ["console", "file"],
            level: "info",
        },
        SchedulerService: {
            appenders: ["console", "file"],
            level: "info",
        },
    },
});

export default log4js;
