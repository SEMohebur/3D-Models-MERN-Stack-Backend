const express = require("express");
const cors = require("cors");
//mongodb
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
//firebase admin
const admin = require("firebase-admin");
require("dotenv").config();
const serviceAccount = require("./models-food-app-firebase-adminsdk-fbsvc-69b2fba3ff.json");
const app = express();
const port = 3000;
app.use(cors());
app.use(express.json());

//firebase admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.mgt1ucj.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

//middleware tocken verify
const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).send({
      message: "unauthorize access",
    });
  }

  const token = authorization.split(" ")[1];

  try {
    await admin.auth().verifyIdToken(token);
    next();
  } catch (error) {
    res.status(401).send({
      message: "unauthorized access",
    });
  }
};

async function run() {
  try {
    // await client.connect();

    const db = client.db("modeldb");
    const modelCollection = db.collection("models");
    const downloadCollection = db.collection("download");
    //api area ////////////////////////////////////

    //get All Model
    app.get("/models", async (req, res) => {
      const result = await modelCollection.find().toArray();
      res.send(result);
    });

    //single model get
    app.get("/models/:id", async (req, res) => {
      const { id } = req.params;
      const objectId = new ObjectId(id);
      const result = await modelCollection.findOne({ _id: objectId });

      res.send({ success: true, result });
    });

    //post modal
    app.post("/models", verifyToken, async (req, res) => {
      const data = req.body;
      const result = await modelCollection.insertOne(data);
      res.send({ success: true, result });
    });

    //update model
    app.put("/models/:id", verifyToken, async (req, res) => {
      const { id } = req.params;
      const data = req.body;
      const objectId = new ObjectId(id);
      const filterId = { _id: objectId };

      const update = {
        $set: data,
      };

      const result = await modelCollection.updateOne(filterId, update);

      res.send({ success: true, result });
    });

    //delete
    app.delete("/models/:id", verifyToken, async (req, res) => {
      const { id } = req.params;

      const result = await modelCollection.deleteOne({ _id: new ObjectId(id) });

      res.send({
        success: true,
        result,
      });
    });

    //latest data / sorted ,limited / #find korle laste toArray korte hoy
    app.get("/latest-models", async (req, res) => {
      const result = await modelCollection
        .find()
        .sort({ created_at: "desc" })
        .limit(6)
        .toArray();
      console.log(result);

      res.send(result);
    });

    //my models
    app.get("/my-models", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await modelCollection
        .find({ created_by: email })
        .toArray();
      res.send(result);
    });

    //download
    app.post("/download/:id", async (req, res) => {
      const data = req.body;
      const id = req.params.id;

      const result = await downloadCollection.insertOne(data);

      const filter = { _id: new ObjectId(id) };
      const update = { $inc: { dawnload: 1 } };
      const downloadeCounted = await modelCollection.updateOne(filter, update);

      res.send({ result, downloadeCounted });
    });

    // get download
    app.get("/my-download", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await downloadCollection
        .find({ downloaded_by: email })
        .toArray();
      res.send(result);
    });

    //search filtering
    app.get("/search", async (req, res) => {
      const search_text = req.query.search;
      const result = await modelCollection
        .find({ name: { $regex: search_text, $options: "i" } })
        .toArray();
      res.send(result);
    });

    ///////////////////////////

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("server is running ");
});

app.get("/labib", (req, res) => {
  res.send("labibe pocha manush");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
