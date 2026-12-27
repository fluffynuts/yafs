import "expect-even-more-jest";
import { Sandbox } from "filesystem-sandbox";
import { faker } from "@faker-js/faker";
import { FsEntities, ls, lsSync } from "../src";
import path from "path";

describe(`lsSync`, () => {
  it(`should return all files and folders in the given folder by default`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(file, faker.word.sample(10));
    // Act
    const result = lsSync(sandbox.path);
    // Assert
    expect(result)
      .toBeEquivalentTo([
        file,
        folder
      ]);
  });

  it(`should return all files and folders in the special folder . by default`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(file, faker.word.sample(10));
    // Act
    const result = await sandbox.run(() => lsSync("."));
    // Assert
    expect(result)
      .toBeEquivalentTo([
        file,
        folder
      ]);
  });

  it(`should return full paths on request`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(file, faker.word.sample(10));
    // Act
    const result = lsSync(sandbox.path, { fullPaths: true });
    // Assert
    expect(result)
      .toBeEquivalentTo([
        sandbox.fullPathFor(file),
        sandbox.fullPathFor(folder)
      ]);
  });

  it(`should return full paths on request (even when given relative path)`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(file, faker.word.sample(10));
    // Act
    const result = await sandbox.run(
      () => lsSync(
        ".",
        {
          fullPaths: true,
          recurse: true
        }
      )
    );
    // Assert
    expect(result)
      .toBeEquivalentTo([
        sandbox.fullPathFor(file),
        sandbox.fullPathFor(folder)
      ]);
  });

  it(`should recurse on request`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10),
      relPath = path.join(folder, file);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(relPath, faker.word.sample());
    // Act
    const result = lsSync(sandbox.path, { recurse: true });
    // Assert
    expect(result)
      .toBeEquivalentTo([
        folder,
        relPath
      ]);
  });

  it(`should return files only on request`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      file = faker.string.alphanumeric(10),
      relPath = path.join(folder, file);
    await sandbox.mkdir(folder);
    await sandbox.writeFile(relPath, faker.word.sample());
    // Act
    const result = lsSync(
      sandbox.path,
      {
        recurse: true,
        entities: FsEntities.files
      }
    );
    // Assert
    expect(result)
      .toBeEquivalentTo([
        relPath
      ]);
  });

  it(`should filter on request`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = "folder",
      file1 = "file1.json",
      file2 = "file2.js",
      otherFile = "file2.txt",
      rel1 = path.join(folder, file1),
      rel2 = path.join(folder, file2);
    await sandbox.writeFile(rel1, faker.word.sample());
    await sandbox.writeFile(rel2, faker.word.sample());
    await sandbox.writeFile(otherFile, faker.word.sample());
    // Act
    const result = lsSync(sandbox.path, {
      recurse: true,
      match: /file2\.js$/
    });
    // Assert
    expect(result)
      .toBeEquivalentTo([
        rel2
      ]);
  });

  it(`should filter on request (full paths)`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = "folder",
      file1 = "file1.json",
      file2 = "file2.js",
      otherFile = "file2.txt",
      rel1 = path.join(folder, file1),
      rel2 = path.join(folder, file2),
      expected = sandbox.fullPathFor(rel2);
    await sandbox.writeFile(rel1, faker.word.sample());
    await sandbox.writeFile(rel2, faker.word.sample());
    await sandbox.writeFile(otherFile, faker.word.sample());
    // Act
    const result = lsSync(sandbox.path, {
      recurse: true,
      fullPaths: true,
      match: /file2\.js$/
    });
    // Assert
    expect(result)
      .toBeEquivalentTo([
        expected
      ]);
  });

  it(`should filter on request (full paths #2)`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.mkdir("src/app");
    await sandbox.mkdir("__tests__");
    await sandbox.writeFile("src/index.js", "require('./app');");
    await sandbox.writeFile("src/app/index.js", "// TODO");
    await sandbox.writeFile("__tests__/index.spec.js", "// TODO");
    // Act
    const result = lsSync(sandbox.path, {
      recurse: true,
      entities: FsEntities.files,
      fullPaths: false,
      match: /^((?!__tests__).)*$/
    });
    // Assert
    expect(result)
      .toBeEquivalentTo([
        path.join("src", "index.js"),
        path.join("src", "app", "index.js")
      ]);
  });

  it(`should allow multiple filters`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.mkdir("include1");
    await sandbox.mkdir("include2");
    await sandbox.mkdir("exclude1");
    await sandbox.mkdir("exclude2");
    await sandbox.writeFile("include1/file1", faker.word.sample())
    // Act
    const result = await sandbox.run(async () => {
      return lsSync(
        ".",
        {
          match: [ /include/, /exclude/ ],
          recurse: true
        }
      )
    });
    // Assert
    expect(result)
      .toHaveLength(5);
  });

  it(`should return [] when the folder doesn't exist`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create(),
      folder = faker.string.alphanumeric(10),
      fullPath = sandbox.fullPathFor(folder);
    // Act
    const result = lsSync(fullPath);
    // Assert
    expect(result)
      .toEqual([]);
  });

  it(`should filter against the relative path`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.mkdir("foo.bar.quux.1.2.3");
    // Act
    const result = await sandbox.run(async () => {
      return lsSync(".", { match: /^foo\.bar\.quux\.\d+\.\d+\.\d+$/ });
    });
    // Assert
    expect(result)
      .toHaveLength(1);
  });

  it(`should respect max-depth setting`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.mkdir("foo/bar/quux");
    // Act
    const result = await sandbox.run(async () => {
      return lsSync(
        ".",
        {
          recurse: true,
          maxDepth: 2
        }
      );
    });
    // Assert
    expect(result)
      .toContain("foo");
    expect(result)
      .toContain(path.join("foo", "bar"));
    expect(result)
      .not.toContain(path.join("foo", "bar", "quux"));
  });

  it(`should stop traversal if it hits an ignored folder`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.mkdir("foo/node_modules/some-module/js");
    // Act
    const result = await sandbox.run(async () => {
      return lsSync(
        ".",
        {
          recurse: true,
          doNotTraverse: /node_modules/
        }
      );
    });
    // Assert
    expect(result)
      .toContain("foo");
    expect(result)
      .toContain(path.join("foo", "node_modules")); // it's not mismatched - we just don't traverse it
    expect(result)
      .not.toContain(path.join("foo", "node_modules", "some-module"));
    expect(result)
      .not.toContain(path.join("foo", "node_modules", "some-module", "js"));
  });

  it(`should include the positive matches and exclude the negative ones`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.writeFile("foo.1.1.1.nupkg", "");
    await sandbox.writeFile("foo.1.1.1.symbols.nupkg", "");
    // Act
    const result = lsSync(sandbox.path, {
      entities: FsEntities.files,
      match: /\.nupkg$/,
      exclude: /\.symbols\.nupkg$/,
      fullPaths: false
    });

    // Assert
    expect(result)
      .toEqual([ "foo.1.1.1.nupkg" ]);
  });

  it(`should include the positive matches and exclude the negative ones`, async () => {
    // Arrange
    const
      sandbox = await Sandbox.create();
    await sandbox.writeFile("foo.1.1.1.nupkg", "");
    await sandbox.writeFile("foo.1.1.1.symbols.nupkg", "");
    // Act
    const result = lsSync(sandbox.path, {
      entities: FsEntities.files,
      match: /\.nupkg$/,
      exclude: /\.symbols\.nupkg$/,
      fullPaths: false
    });

    // Assert
    expect(result)
      .toEqual([ "foo.1.1.1.nupkg" ]);
  });

  describe(`quick return via stopOnFirstMatch: true`, () => {
    describe(`listing files in a folder, no recursion`, () => {
      describe(`when no filters`, () => {
        it(`should stop on first match`, async () => {
          // Arrange
          const
            sandbox = await Sandbox.create(),
            a = await sandbox.writeFile("a.js", "console.log('a');"),
            b = await sandbox.writeFile("b.js", "console.log('b');"),
            c = await sandbox.writeFile("c.js", "console.log('c');");
          // Act
          const result = lsSync(sandbox.path, {
            stopOnFirstMatch: true
          });
          // Assert
          expect(result)
            .toEqual([ "a.js" ]);
        });
      });
      describe(`when have filter`, () => {
        it(`should stop on first match`, async () => {
          // Arrange
          const
            sandbox = await Sandbox.create(),
            a = await sandbox.writeFile("a.js", "console.log('a');"),
            b = await sandbox.writeFile("b.js", "console.log('b');"),
            c = await sandbox.writeFile("c.js", "console.log('c');");
          // Act
          const result = lsSync(sandbox.path, {
            stopOnFirstMatch: true,
            match: /b/
          });
          // Assert
          expect(result)
            .toEqual([ "b.js" ]);
        });
      });
    });
    describe(`listing files in a tree`, () => {
      describe(`when have no filter`, () => {
        describe(`when file entities selected`, () => {
          it(`should stop on the first file`, async () => {
            // Arrange
            const
              sandbox = await Sandbox.create(),
              z = await sandbox.writeFile("first/z.js", "console.log('z');"),
              a = await sandbox.writeFile("first/second/a.js", "console.log('a');"),
              expected = path.join("first", "z.js");
            // Act
            const result = lsSync(sandbox.path, {
              entities: FsEntities.files,
              recurse: true,
              stopOnFirstMatch: true
            });
            // Assert
            expect(result)
              .toEqual([ expected ]);
          });
        });
        describe(`when folder entities selected`, () => {
          it(`should stop on the first folder`, async () => {
            // Arrange
            const
              sandbox = await Sandbox.create(),
              z = await sandbox.writeFile("first/z.js", "console.log('z');"),
              a = await sandbox.writeFile("first/second/a.js", "console.log('a');"),
              s = await sandbox.mkdir("second");
            // Act
            const result = lsSync(sandbox.path, {
              entities: FsEntities.folders,
              recurse: true,
              stopOnFirstMatch: true
            });
            // Assert
            expect(result)
              .toEqual([ "first" ]);
          });
        });
      });
      describe(`when have a filter`, () => {
        describe(`when file entities selected`, () => {
          it(`should stop on the first matched file`, async () => {
            // Arrange
            const
              sandbox = await Sandbox.create(),
              z = await sandbox.writeFile("first/z.js", "console.log('z');"),
              a = await sandbox.writeFile("first/second/a.js", "console.log('a');"),
              expected = path.join("first", "second", "a.js");
            // Act
            const result = lsSync(sandbox.path, {
              entities: FsEntities.files,
              recurse: true,
              stopOnFirstMatch: true,
              match: /a.js/
            });
            // Assert
            expect(result)
              .toEqual([ expected ]);
          });
        });
        describe(`when folder entities selected`, () => {
          it(`should stop on the first matched folder (1)`, async () => {
            // Arrange
            const
              sandbox = await Sandbox.create(),
              z = await sandbox.writeFile("first/z.js", "console.log('z');"),
              a = await sandbox.writeFile("first/second/a.js", "console.log('a');"),
              other = await sandbox.mkdir("first/other"),
              otherOther = await sandbox.mkdir("first/other/wat/other"),
              s = await sandbox.mkdir("second");
            // Act
            const result = lsSync(sandbox.path, {
              entities: FsEntities.folders,
              recurse: true,
              stopOnFirstMatch: true,
              match: /second/
            });
            // Assert
            expect(result)
              .toEqual([ "second" ]);
          });
          it(`should stop on the first matched folder (2)`, async () => {
            // Arrange
            const
              sandbox = await Sandbox.create(),
              z = await sandbox.writeFile("first/z.js", "console.log('z');"),
              a = await sandbox.writeFile("first/second/a.js", "console.log('a');"),
              other = await sandbox.mkdir("first/other"),
              otherOther = await sandbox.mkdir("first/other/wat/other"),
              s = await sandbox.mkdir("second"),
              expected = path.join("first/other");
            // Act
            const result = lsSync(sandbox.path, {
              entities: FsEntities.folders,
              recurse: true,
              stopOnFirstMatch: true,
              match: /other/
            });
            // Assert
            expect(result)
              .toEqual([ expected ]);
          });
        });
      });
    });
  });

  describe(`matching with functions, matchAny and matchAll`, () => {
    async function createSandbox() {
      const sandbox = await Sandbox.create();
      await sandbox.writeFile("a.js", "");
      await sandbox.writeFile("a.spec.js", "");
      await sandbox.writeFile("b.ts", "");
      await sandbox.writeFile("sub/a.ts", "");
      await sandbox.writeFile("sub/c.txt", "");
      return sandbox;
    }

    const
      subA = path.join("sub", "a.ts"),
      subC = path.join("sub", "c.txt"),
      isTypescript = (p: string) => p.endsWith(".ts"),
      startsWithA = (p: string) => path.basename(p).startsWith("a");

    [
      {
        label: `match: function`,
        options: { match: isTypescript },
        expected: [ "b.ts", subA ]
      },
      {
        label: `match: array of regex and function (any)`,
        options: { match: [ /\.txt$/, isTypescript ] },
        expected: [ "b.ts", subA, subC ]
      },
      {
        label: `matchAny`,
        options: { matchAny: [ /\.txt$/, isTypescript ] },
        expected: [ "b.ts", subA, subC ]
      },
      {
        label: `matchAll`,
        options: { matchAll: [ /\.js$/, startsWithA, /spec/ ] },
        expected: [ "a.spec.js" ]
      },
      {
        label: `match, matchAny and matchAll together`,
        options: {
          match: startsWithA,
          matchAny: [ /\.js$/, isTypescript ],
          matchAll: [ /a/, (p: string) => !p.includes("spec") ]
        },
        expected: [ "a.js", subA ]
      },
      {
        label: `matchAny with exclude`,
        options: { matchAny: [ /\.js$/, isTypescript ], exclude: /^sub/ },
        expected: [ "a.js", "a.spec.js", "b.ts" ]
      },
      {
        label: `empty matchAny and matchAll (no filtering)`,
        options: { matchAny: [], matchAll: [] },
        expected: [ "a.js", "a.spec.js", "b.ts", subA, subC ]
      }
    ].forEach(({ label, options, expected }) => {
      it(`should support ${label}`, async () => {
        // Arrange
        const sandbox = await createSandbox();
        // Act
        const result = lsSync(sandbox.path, {
          recurse: true,
          entities: FsEntities.files,
          ...options
        });
        // Assert
        expect(result)
          .toBeEquivalentTo(expected);
      });
    });

    it(`should provide the relative path to functions, even when fullPaths is set`, async () => {
      // Arrange
      const
        sandbox = await createSandbox(),
        seen: string[] = [];
      // Act
      const result = lsSync(sandbox.path, {
        recurse: true,
        fullPaths: true,
        entities: FsEntities.files,
        match: p => {
          seen.push(p);
          return p === subA;
        }
      });
      // Assert
      expect(result)
        .toEqual([ sandbox.fullPathFor(subA) ]);
      expect(seen)
        .toBeEquivalentTo([ "a.js", "a.spec.js", "b.ts", subA, subC ]);
    });

    [ "a.js", subA ].forEach(target => {
      it(`should surface an error thrown by a function (${target})`, async () => {
        // Arrange
        const
          sandbox = await createSandbox(),
          options = {
            recurse: true,
            match: (p: string) => {
              if (p === target) {
                throw new Error("filter failed");
              }
              return true;
            }
          };
        // Act
        // Assert
        expect(() => lsSync(sandbox.path, options))
          .toThrow("filter failed");
      });
    });
  });

  afterAll(async () => {
    await Sandbox.destroyAll();
  });
});
