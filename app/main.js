const net = require("net");
const fs = require("fs");
const zlib = require("zlib");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

// Parse command line arguments for --directory
let directory = "tmp/";
const args = process.argv;
for (let i = 0; i < args.length; i++) {
    if (args[i] === "--directory" && i + 1 < args.length) {
        directory = args[i + 1];
        // Ensure directory ends with /
        if (!directory.endsWith("/")) {
            directory += "/";
        }
        break;
    }
}

// TODO: Uncomment the code below to pass the first stage
const server = net.createServer((socket) => {

    socket.on("close", () => {
        socket.end();
    });

    socket.on("data", (data) => {
        const request = new Request(data.toString().split("\r\n"));
        const method = request.method();
        const path = request.getHeadersByKey(0);
        const isCloseConnection = request.getHeadersByKey("Connection") === "close";

        if (isCloseConnection) {
            socket.write("HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n");
            socket.end();
            return;
        }
        switch (true) {
            case path === "/":
                socket.write("HTTP/1.1 200 OK\r\n\r\n");
                break;
            case path === "/user-agent":
                const userAgent = request.getHeadersByKey("User-Agent");
                socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${userAgent.length}\r\n\r\n${userAgent}`);
                break;
            case path.startsWith("/echo/"):
                const validEncodings = ["gzip", "deflate", "br"];
                const echoAfter = path.slice(6);
                const acceptEncoding = request.getHeadersByKey("Accept-Encoding");
                if (acceptEncoding) {
                    const encodings = acceptEncoding.split(",").map(encoding => encoding.trim());
                    let returnEncoding = null;
                    for (const encoding of encodings) {
                        if (validEncodings.includes(encoding)) {
                            returnEncoding = encoding;
                            break;
                        }
                    }
                    if (returnEncoding) {
                        console.log("returnEncoding", returnEncoding);
                        const compressed = zlib.gzipSync(echoAfter);

                        socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Encoding: ${returnEncoding}\r\nContent-Length: ${compressed.length}\r\n\r\n`);
                        socket.write(compressed);
                        break;
                    } else {
                        socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${echoAfter.length}\r\n\r\n${echoAfter}`);
                        break;
                    }
                } else {
                    socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${echoAfter.length}\r\n\r\n${echoAfter}`);
                    break;
                }
            case path.startsWith("/files/") && method === "POST": {
                const contentType = request.getHeadersByKey("Content-Type");
                if (contentType === 'application/octet-stream') {
                    const filePath = directory + path.slice(7);
                    try {
                        fs.writeFileSync(filePath, request.body());
                        socket.write("HTTP/1.1 201 Created\r\n\r\n");
                    } catch (error) {
                        socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
                    }
                    break;
                }
                socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
                break;
            }
            case path.startsWith("/files/"): {
                const filePath = directory + path.slice(7);
                try {
                    const fileContent = fs.readFileSync(filePath, "utf8");
                    socket.write(`HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: ${fileContent.length}\r\n\r\n${fileContent}`);
                } catch (error) {
                    socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
                }
                break;
            }

            default:
                socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
                break;
        }
    });
});

class Request {
    constructor(headers) {
        this.headers = headers;
    }
    getHeadersByKey(key) {
        let headerValue = null;
        this.headers.forEach((header, index) => {
            if (isNumeric(key) && key === index) {
                headerValue = header.split(" ")[1];
            }
            if (header.startsWith(key)) {
                headerValue = header.split(": ")[1];
            }
        })
        return headerValue;
    }
    body() {
        return this.headers[this.headers.length - 1];
    }
    method() {
        return this.headers[0].split(" ")[0];
    }
}

const isNumeric = (value) => {
    return !isNaN(value);
}
server.listen(4221, "localhost");
