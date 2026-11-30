
import app from "./app.js";
import { config } from "dotenv";
import { connection } from "./database/connection.js";

config({ path: "./config/config.env" });

const PORT = process.env.PORT || 4000;

connection();

app.listen(PORT, () => {
  console.log(`Server listening at port ${PORT}`);
});
