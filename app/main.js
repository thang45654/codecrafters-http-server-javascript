const net = require("net");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

// TODO: Uncomment the code below to pass the first stage
const server = net.createServer((socket) => {
  socket.on("close", () => {
    socket.end();
  });

  socket.on("data", (data) => {
    const request = data.toString();
    const path = request.split(" ")[1];
    if (path === "/") {
      socket.write("HTTP/1.1 200 OK\r\n\r\n");
    } else if (path.startsWith("/echo")) {
        const echoAfter = path.slice(6);
        console.log("echoAfter", echoAfter);
        socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${echoAfter.length}\r\n\r\n${echoAfter}`);
    } else {
      socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
    }
    
  });
});

server.listen(4221, "localhost");
