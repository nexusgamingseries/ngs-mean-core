//require express and socket io
const express = require("express");
// const io = require('socket.io');
// const WebSocket = require('ws');

//host name and port
const hostname = process.env.hostname;
const port = process.env.PORT;

//bootstrap express server
const app = express();

function listen() {
    return app.listen(port, hostname, () => {
        console.log(`Server ${hostname} running on ${port}`);
    });
}

module.exports = { app, listen };
