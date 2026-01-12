import net from "net";
import { fileURLToPath } from "url";
import path from "path";
import os from "os";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to get local IP
const getLocalIpAddress = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
};

// ESC/POS commands
const ESC = "\x1B";
const GS = "\x1D";

const commands = {
  INIT: ESC + "@",
  CUT: GS + "V" + "\x41" + "\x03",
  FEED_LINES: (n) => ESC + "d" + String.fromCharCode(n),
  SET_ALIGN_LEFT: ESC + "a" + "\x00",
  SET_ALIGN_CENTER: ESC + "a" + "\x01",
  SET_ALIGN_RIGHT: ESC + "a" + "\x02",
  SET_FONT_A: ESC + "!" + "\x00",
  SET_BOLD_ON: ESC + "E" + "\x01",
  SET_BOLD_OFF: ESC + "E" + "\x00",
  HORIZONTAL_LINE: "-".repeat(32) + "\n",
};

// Helper: Send command to socket
const sendCommand = (socket, command) => {
  return new Promise((resolve, reject) => {
    if (socket.destroyed) {
      return reject(new Error("Socket destroyed"));
    }
    const buf = Buffer.isBuffer(command) ? command : Buffer.from(command);
    const success = socket.write(buf, (err) => {
      if (err) reject(err);
      else resolve();
    });
    if (!success) {
      // drain event will be emitted when buffer is empty
      socket.once('drain', resolve);
    }
  });
};

const loadLogoEscPos = () => {
  // Logic to load logo if needed (placeholder)
  return null;
};

// -------------- PRINT BILL --------------
export const printBill = async (orderDayBill, unit, order, products, qrToken = null) => {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    const TIMEOUT = 10000; // Increased timeout to 10s
    socket.setTimeout(TIMEOUT);

    const printerIP = unit.printer_ip;
    const printerPort = parseInt(unit.printer_port) || 9100;

    console.log(`[Printer] Attempting to connect to ${printerIP}:${printerPort}...`);

    let isConnected = false;

    socket.on("connect", async () => {
      isConnected = true;
      console.log(`[Printer] Connected to ${printerIP}:${printerPort}. Sending print data...`);

      try {
        await sendCommand(socket, commands.INIT);

        // Logo (Optional)
        // const logo = loadLogoEscPos();
        // if (logo) { ... }

        // Unit Name
        const unitName = (unit?.name || "CANTEEN")
          .toString()
          .replace(/[^\x20-\x7E]/g, "");

        await sendCommand(socket, commands.SET_ALIGN_CENTER);
        await sendCommand(socket, commands.SET_BOLD_ON);
        await sendCommand(socket, unitName + "\n");
        await sendCommand(socket, commands.SET_BOLD_OFF);

        await sendCommand(socket, commands.SET_ALIGN_LEFT);
        await sendCommand(socket, commands.HORIZONTAL_LINE);

        // QR CODE (URL)
        if (qrToken) {
          try {
            // Construct Validation URL
            // Assuming frontend runs on port 5173 (Vite default)
            const localIp = getLocalIpAddress();
            const qrUrl = `http://${localIp}:5173/verify/${qrToken}`;
            console.log(`[Printer] Generating QR Code for: ${qrUrl}`);

            const model = 49; // Model 2
            const size = 6;   // Size
            const errorCorrection = 48; // Level L

            // Store QR Data
            const qrBytes = Buffer.from(qrUrl, 'utf8');
            const dataLen = qrBytes.length + 3;
            const pL = dataLen % 256;
            const pH = Math.floor(dataLen / 256);

            await sendCommand(socket, commands.SET_ALIGN_CENTER);

            // Function 167: Set QR Code size
            await sendCommand(socket, Buffer.from([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, size]));
            // Function 169: Set Error Correction
            await sendCommand(socket, Buffer.from([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, errorCorrection]));

            // Function 180: Store Data
            // Header: GS ( k pL pH cn fn m
            const storeHeader = Buffer.from([0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30]);
            await sendCommand(socket, storeHeader);
            await sendCommand(socket, qrBytes);

            // Function 181: Print QR
            await sendCommand(socket, Buffer.from([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30]));
            await sendCommand(socket, "\n");

          } catch (qrErr) {
            console.error("[Printer] QR generation error:", qrErr.message);
          }
        }

        // Bill Details
        await sendCommand(socket, commands.SET_ALIGN_LEFT);
        if (orderDayBill.status === 'PENDING') {
          await sendCommand(socket, commands.SET_ALIGN_CENTER);
          await sendCommand(socket, commands.SET_BOLD_ON);
          await sendCommand(socket, "--- PENDING BILL ---\n");
          await sendCommand(socket, commands.SET_BOLD_OFF);
          await sendCommand(socket, commands.SET_ALIGN_LEFT);
        }

        if (order.order_code) {
          await sendCommand(socket, commands.SET_BOLD_ON);
          await sendCommand(socket, `Order Ref: ${order.order_code}\n`);
          await sendCommand(socket, commands.SET_BOLD_OFF);
        }
        await sendCommand(socket, `Bill ID: ${orderDayBill.id}\n`);
        const billDateObj = new Date(orderDayBill.bill_date);
        await sendCommand(
          socket,
          `Bill Date: ${billDateObj.toLocaleDateString("en-IN")}\n`
        );
        await sendCommand(socket, commands.HORIZONTAL_LINE);

        // Products
        // Define column logic: Name (Left), Qty x Price (Center/Right), Total (Right)
        // Simple format:
        // Item Name
        //   Qty x Price ........... Total
        for (const item of products) {
          const product = item.product;
          const name = (product?.name_en || "Item").replace(/[^\x20-\x7E]/g, "");
          const qty = item.quantity;
          const price = Number(item.unit_price || 0).toFixed(2);
          const itemTotal = Number(item.total_price || 0).toFixed(2);

          await sendCommand(socket, `${name}\n`);

          const lineLeft = `  ${qty} x ${price}`;

          if (orderDayBill.status === 'PAID') {
            const lineRight = `Rs ${itemTotal}`;
            // Max width 32 chars commonly for thermal
            const padding = Math.max(1, 32 - lineLeft.length - lineRight.length);
            const spaces = " ".repeat(padding);
            await sendCommand(socket, lineLeft + spaces + lineRight + "\n");
          } else {
            // Just show quantity and rate (no total for pending bills)
            await sendCommand(socket, lineLeft + "\n");
          }
        }

        await sendCommand(socket, commands.HORIZONTAL_LINE);

        if (orderDayBill.status === 'PAID') {
          // Payment Info
          const modeMap = {
            UPI: "UPI Payment",
            CASH: "Cash Payment",
            FREE: "Free Meal",
            GUEST: "Guest (Unpaid)",
            PENDING: "Pending"
          };
          const modeDisplay = modeMap[order.payment_mode] || order.payment_mode;
          await sendCommand(socket, `Payment: ${modeDisplay}\n`);

          // Grand Total
          let total = products.reduce((acc, curr) => acc + Number(curr.total_price || 0), 0);

          await sendCommand(socket, "\n");
          await sendCommand(socket, commands.SET_ALIGN_RIGHT);
          await sendCommand(socket, commands.SET_BOLD_ON);
          await sendCommand(socket, `TOTAL: Rs ${total.toFixed(2)}\n`);
          await sendCommand(socket, commands.SET_BOLD_OFF);
        } else {
          await sendCommand(socket, commands.SET_ALIGN_CENTER);
          await sendCommand(socket, "(Unpaid/Pending Bill)\n");
        }

        await sendCommand(socket, commands.SET_ALIGN_CENTER);
        await sendCommand(
          socket,
          `\n${new Date().toLocaleString("en-IN")}\n`
        );

        await sendCommand(socket, commands.FEED_LINES(3));
        await sendCommand(socket, commands.CUT);

        console.log(`[Printer] Data sent successfully to ${printerIP}`);
        socket.end();
        resolve(true);

      } catch (err) {
        console.error(`[Printer] Error during print sequence: ${err.message}`);
        socket.destroy();
        reject(err);
      }
    });

    socket.on("error", (err) => {
      console.error(`[Printer] Connection error to ${printerIP}:${printerPort} - ${err.message}`);
      socket.destroy();
      // Only reject if we haven't resolved yet
      if (!isConnected) reject(err);
    });

    socket.on("timeout", () => {
      console.error(`[Printer] Connection timed out to ${printerIP}:${printerPort}`);
      socket.destroy();
      reject(new Error("Printer timeout"));
    });

    // Initiate connection
    socket.connect(printerPort, printerIP);
  });
};

// -------------- PING --------------
export const pingPrinter = async (unit) => {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    socket.setTimeout(2000);
    const printerIP = unit.printer_ip;
    const printerPort = parseInt(unit.printer_port) || 9100;

    socket.on("connect", async () => {
      socket.end();
      resolve(true);
    });

    socket.on("error", (err) => {
      socket.destroy();
      reject(err);
    });

    socket.on("timeout", () => {
      socket.destroy();
      reject(new Error("Printer ping timeout"));
    });

    socket.connect(printerPort, printerIP);
  });
};
