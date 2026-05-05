module.exports = {
    apps: [
        {
            name: "7gui523-server",
            script: "server/server.js",
            cwd: "/opt/7gui523",
            instances: 1,
            exec_mode: "fork",
            watch: false,
            env: {
                NODE_ENV: "production",
                PORT: "56383"
            }
        }
    ]
};
