const net = require("net");
const fs = require("fs");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

// TODO: Uncomment the code below to pass the first stage
const server = net.createServer((socket) => {
    socket.on("close", () => {
        socket.end();
    });

    socket.on("data", (data) => {
        const request = data.toString();
        const headers = request.split("\r\n");
        const path = getHeadersByKey(headers, 0);
        console.log("path", path);

        switch (true) {
            case path === "/":
                socket.write("HTTP/1.1 200 OK\r\n\r\n");
                break;
            case path === "/user-agent":
                const userAgent = getHeadersByKey(headers, "User-Agent");
                console.log("userAgent", userAgent);
                socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${userAgent.length}\r\n\r\n${userAgent}`);
                break;
            case path.startsWith("/echo/"):
                const echoAfter = path.slice(6);
                console.log("echoAfter", echoAfter);
                socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${echoAfter.length}\r\n\r\n${echoAfter}`);
                break;
            case path.startsWith("/files/"):
                const filePath =  "tmp/" + path.slice(7);
                try {
                    const fileContent = fs.readFileSync(filePath, "utf8");
                    socket.write(`HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: ${fileContent.length}\r\n\r\n${fileContent}`);
                } catch (error) {
                    socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
                }
                break;

            default:
                socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
                break;
        }
    });
});

const getHeadersByKey = (headers, key) => {
    let headerValue = null;
    headers.forEach((header, index) => {
        if (isNumeric(key) && key === index) {
            headerValue = header.split(" ")[1];
        }
        if (header.startsWith(key)) {
            headerValue = header.split(": ")[1];
        }
    })
    return headerValue;
}

const isNumeric = (value) => {
    return !isNaN(value);
}
server.listen(4221, "localhost");
