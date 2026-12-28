import { Sandbox } from "filesystem-sandbox";
import * as path from "path";
import { FsEntities, ls, lsSync } from "../src";

for (const list of [ ls, lsSync ]) {
  describe(`${list.name} path filters`, () => {
    let sandbox: Sandbox;
    const files = [ "app.js", "app.ts", "notes.md", "test.js", "test.ts" ];

    beforeEach(async () => {
      sandbox = await Sandbox.create();
      for (const file of files) {
        await sandbox.writeFile(file, "");
      }
    });

    afterEach(async () => {
      await Sandbox.destroyAll();
    });

    it("passes relative paths to match even when returning full paths", async () => {
      const nested = path.join("src", "app.ts");
      await sandbox.writeFile(nested, "");
      const result = await list(sandbox.path, {
        recurse: true,
        fullPaths: true,
        match: p => p === nested
      });
      expect(result).toEqual([ sandbox.fullPathFor(nested) ]);
    });

    it("accepts any matching regex or predicate in matchAny", async () => {
      const result = await list(sandbox.path, {
        matchAny: [ /\.js$/g, p => p === "notes.md" ]
      });
      expect(result).toEqual([ "app.js", "notes.md", "test.js" ]);
    });

    it("requires every regex and predicate in matchAll", async () => {
      const result = await list(sandbox.path, {
        matchAll: [ /^app/, p => p.endsWith(".ts") ]
      });
      expect(result).toEqual([ "app.ts" ]);
    });

    it("combines inclusion filters and still honors exclude", async () => {
      const result = await list(sandbox.path, {
        match: [ /\.js$/, p => p.endsWith(".ts") ],
        matchAny: [ /^app/, /^test\.ts$/, /notes/ ],
        matchAll: [ p => p !== "app.js" ],
        exclude: /^test\.ts$/
      });
      expect(result).toEqual([ "app.ts" ]);
    });

    it("keeps the existing empty match behavior and uses some/every for empty groups", async () => {
      expect(await list(sandbox.path, { match: [], matchAll: [] })).toEqual(files);
      expect(await list(sandbox.path, { matchAny: [] })).toEqual([]);
    });

    it("propagates a predicate error from a nested folder", async () => {
      const nested = path.join("src", "app.ts");
      await sandbox.writeFile(nested, "");
      const run = async () => list(sandbox.path, {
        recurse: true,
        entities: FsEntities.files,
        match: p => {
          if (p === nested) {
            throw new Error("failed to match");
          }
          return false;
        }
      });
      await expect(run()).rejects.toThrow("failed to match");
    });
  });
}
