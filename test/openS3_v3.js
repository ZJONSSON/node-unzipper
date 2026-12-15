import { test } from "tap";
import fs from "fs";
import Stream from "stream"; // "node:stream"
import { Open } from "../index.js";

const version = +process.version.replace("v", "").split(".")[0];
const isCommonJS = typeof require === "function";

function createS3ClientMock(buffer) {
  return {
    send: async function(command) {
      if (command.constructor.name == "HeadObjectCommand") {
        return {
          ContentLength: buffer.length,
        };
      }

      if (command.constructor.name == "GetObjectCommand") {
        const match = command.input.Range.match(/^bytes=(\d+)-(\d*)$/);
        const offset = Number(match[1]);
        const end = match[2] ? Number(match[2]) + 1 : undefined;
        const stream = Stream.PassThrough();

        stream.end(buffer.slice(offset, end));

        return {
          Body: stream,
        };
      }

      throw new Error("Unexpected command: " + command.constructor.name);
    },
  };
}

test(
  "get content of a single file entry out of a zip",
  { skip: version < 16 && !isCommonJS },
  function (t) {
    const archive = "./testData/compressed-standard/archive.zip";
    const buffer = fs.readFileSync(archive);
    const client = createS3ClientMock(buffer);

    // Node 10 cannot parse the SDK. In the CommonJS suite, stub only the
    // command constructors used by the mock client, not the S3 adapter.
    const open = version < 16 ? t.mock("../index.js", {
      "@aws-sdk/client-s3": {
        HeadObjectCommand: function HeadObjectCommand(input) { this.input = input; },
        GetObjectCommand: function GetObjectCommand(input) { this.input = input; },
      },
    }).Open : Open;

    return open.s3_v3(client, {
      Bucket: "test",
      Key: "archive.zip",
    }).then(function (d) {
      const file = d.files.filter(function (file) {
        return file.path == "file.txt";
      })[0];

      return file.buffer().then(function (str) {
        const fileStr = fs.readFileSync("./testData/compressed-standard/inflated/file.txt", "utf8");
        t.equal(str.toString(), fileStr);
        t.end();
      });
    });
  }
);
