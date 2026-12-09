
require("dotenv").config();

const createApp = require("./app");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const app = await createApp();

    app.listen(PORT, () => {
      console.log(
        `QuickBill backend running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start QuickBill backend:", error);
    process.exit(1);
  }
}

startServer();
