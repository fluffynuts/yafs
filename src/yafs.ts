import * as fs from "./fs";
import { WriteFileOptions, Stats } from "./fs";
import * as path from "path";
import * as os from "os";

const textOptions = { encoding: "utf8" as BufferEncoding };

interface ReadFileOptions {
    encoding: string | null | BufferEncoding;
    flags?: string;
}

/**
 * Reads the file at the provided location
 * @param at
 * @param opts
 */
export async function readFile(at: string, opts?: ReadFileOptions): Promise<Buffer> {
    await verifyPathIsFile(at);
    return new Promise((resolve, reject) => {
        if (opts) {
            fs.readFile(at, opts as any, (err, data) => {
                return err ? reject(err) : resolve(data);
            });
        } else {
            fs.readFile(at, (err, data) => {
                return err ? reject(err) : resolve(data);
            });
        }
    })
}

async function verifyPathIsFile(at: string): Promise<void> {
    if (await folderExists(at)) {
        throw new Error(`Can't read folder '${at}' as a file`);
    }
    if (!await fileExists(at)) {
        throw new Error(`File not found: '${at}`);
    }
}

function verifyPathIsFileSync(at: string): void {
    if (folderExistsSync(at)) {
        throw new Error(`Can't read folder '${at}' as a file`);
    }
    if (!fileExistsSync(at)) {
        throw new Error(`File not found: '${at}`);
    }
}

/**
 *
 * Reads the text file at the given location with the provided contents
 * - will create any required supporting folders
 * @param at
 */
export async function readTextFile(at: string): Promise<string> {
    await verifyPathIsFile(at);
    return new Promise((resolve, reject) => {
        fs.readFile(at, textOptions, (err: NodeJS.ErrnoException | null, data: string) => {
            return err
                ? reject(err)
                : resolve(data);
        })
    });
}

export async function readTextFileLines(at: string): Promise<string[]> {
    return splitIntoLines(
        await readTextFile(at)
    );
}

/**
 * Convenience: wrapper around fs.readFileSync with text file options
 * - you should only select this if you have no option to go async
 * @param at
 */
export function readTextFileSync(at: string): string {
    return readFileSync(at, textOptions).toString();
}

/**
 * Reads the file synchronously
 * @param at
 * @param opts
 */
export function readFileSync(at: string, opts?: ReadFileOptions | null): Buffer {
    verifyPathIsFileSync(at);
    return fs.readFileSync(at, opts as any /* looks like something is up with typings, gonna force it */);
}

export function readTextFileLinesSync(at: string): string[] {
    return splitIntoLines(
        readTextFileSync(at)
    );
}

function splitIntoLines(str: string) {
    return str.indexOf("\r\n") > -1
        ? str.split(/\r\n/)
        : str.split(/\n/);
}

/**
 * Writes the file at the given location with the provided contents
 * - will create any required supporting folders
 * @param at
 * @param contents
 * @param options
 */
export async function writeFile(
    at: string,
    contents: Buffer | string,
    options?: WriteFileOptions
): Promise<void> {
    await mkdir(path.dirname(at));
    return new Promise((resolve, reject) => {
        // all of options is supposed to be optional, but the typings demand
        // a concrete options -- future proof by taking different routes
        if (options) {
            fs.writeFile(at, contents, options, err => {
                return err ? reject(err) : resolve();
            });
        } else {
            fs.writeFile(at, contents, err => {
                return err ? reject(err) : resolve();
            });
        }
    });
}

export function writeFileSync(
    at: string,
    contents: Buffer | string,
    options?: WriteFileOptions
) {
    mkdirSync(path.dirname(at));
    if (options) {
        fs.writeFileSync(at, contents, options);
    } else {
        fs.writeFileSync(at, contents);
    }
}

export function writeTextFileSync(
    at: string,
    contents: string | string[],
    options?: TextWriteFileOptions
): void {
    if (Array.isArray(contents)) {
        contents = contents.join(options?.eol || "\n");
    }
    writeFileSync(at, Buffer.from(contents), options);
}

export type TextWriteFileOptions = WriteFileOptions & {
    eol: string;
};

/**
 * Writes the text file at the given location with the provided contents
 * - will create any required supporting folders
 * @param at
 * @param contents
 * @param options
 */
export function writeTextFile(
    at: string,
    contents: string | string[],
    options?: TextWriteFileOptions
): Promise<void> {
    if (Array.isArray(contents)) {
        contents = contents.join(options?.eol || "\n");
    }
    return writeFile(at, Buffer.from(contents), options);
}

/**
 * Creates the required folder if it doesn't exist, including any
 * supporting folders. Does not error if the folder already exists.
 * @param at
 */
export async function mkdir(at: string): Promise<void> {
    const
        parts = at.split(/[\\|\/]/);
    if (os.platform() !== "win32" && parts.length > 1) {
        if (parts[0] === "") {
            // we were given an absolute path, starting at /
            // -> need to remove the leading empty part &
            //    prepend / onto the new leading part
            parts.splice(0, 1);
            parts[0] = `/${parts[0]}`;
        }
    }
    for (let i = 0; i < parts.length; i++) {
        const current = path.join(...parts.slice(0, i + 1));
        if (await folderExists(current)) {
            continue;
        }

        await mkdirWithFs(current);
    }
}

function mkdirWithFs(at: string): Promise<void> {
    return new Promise((resolve, reject) => {
        fs.mkdir(at, err => {
            if (err && err.code === "EEXIST") {
                // already exists, our work is technically done
                return resolve();
            }
            return err ? reject(err) : resolve();
        });
    });
}

export function mkdirSync(at: string): void {
    const
        parts = at.split(/[\\|\/]/);
    if (os.platform() !== "win32" && parts.length > 1) {
        if (parts[0] === "") {
            // we were given an absolute path, starting at /
            // -> need to remove the leading empty part &
            //    prepend / onto the new leading part
            parts.splice(0, 1);
            parts[0] = `/${parts[0]}`;
        }
    }
    for (let i = 0; i < parts.length; i++) {
        const current = path.join(...parts.slice(0, i + 1));
        if (folderExistsSync(current)) {
            continue;
        }

        fs.mkdirSync(current);
    }
}


/**
 * Tests if the given path is a folder
 * @param at
 */
export async function folderExists(at: string): Promise<boolean> {
    const st = await stat(at);
    return !!st && st.isDirectory();
}

/**
 * Tests if the given path is a folder
 * @param at
 */
export function folderExistsSync(at: string): boolean {
    try {
        const st = statSync(at);
        return !!st && st.isDirectory();
    } catch (e) {
        return false;
    }
}

/**
 * Tests if the given path is a file
 * @param at
 */
export async function fileExists(at: string): Promise<boolean> {
    const st = await stat(at);
    return !!st && st.isFile();
}

/**
 * Tests if the given path is a file
 * @param at
 */
export function fileExistsSync(at: string): boolean {
    try {
        const st = statSync(at);
        return !!st && st.isFile();
    } catch (e) {
        return false;
    }
}

/**
 * Tests if the given path exists at all (could be a folder, file, FIFO, whatever)
 * @param at
 */
export async function exists(at: string): Promise<boolean> {
    const st = await stat(at);
    return !!st;
}

/**
 * Tests if the given path exists at all (could be a folder, file, FIFO, whatever)
 * @param at
 */
export function existsSync(at: string): boolean {
    try {
        return !!fs.statSync(at);
    } catch (e) {
        return false;
    }
}

/**
 * Provides a safe, promise-enclosed wrapper around fs.stat
 * - you either get back a stats object or null, never an error
 * @param at
 */
export function stat(at: string): Promise<Stats | null> {
    return new Promise((resolve) => {
        try {
            fs.stat(at, (err, st) => {
                resolve(err
                    ? null
                    : st
                );
            });
        } catch (e) {
            resolve(null);
        }
    });
}

/**
 * Provides a safe, synchronous wrapper around fs.statSync
 * - you either get back a stats object or null, never an error
 * @param at
 */
export function statSync(at: string): Stats | null {
    try {
        return fs.statSync(at)
    } catch (e) {
        return null;
    }
}

export enum FsEntities {
    files = 1,
    folders = 2,
    all = 3
}

export type ErrorHandler = (e: NodeJS.ErrnoException) => Promise<void> | void;

/**
 * Tests a path found by ls: either a regular expression or a function
 * which returns true for paths which should be included. Both are given
 * the path relative to the starting point of ls, irrespective of the
 * fullPaths option.
 */
export type LsFilter = RegExp | ((relativePath: string) => boolean);

export interface LsOptions {
    /**
     * flag: return results as full absolute paths
     * - set to false or omit to get paths relative
     *   to the starting point of ls
     */
    fullPaths?: boolean;
    recurse?: boolean;
    /**
     * optional entity type filter (defaults to return files and folders)
     */
    entities?: FsEntities;
    /**
     * RegEx or function to match for inclusion on any part of the
     * relative path for each entry that is found whilst traversing
     * the filesystem. When given an array, any one match is enough.
     */
    match?: LsFilter | LsFilter[],

    /**
     * Include entries which are matched by at least one of these filters
     * - when combined with match and / or matchAll, entries must satisfy
     *   every option which was provided
     * - an empty array applies no filtering
     */
    matchAny?: LsFilter[],

    /**
     * Include only entries which are matched by all of these filters
     * - when combined with match and / or matchAny, entries must satisfy
     *   every option which was provided
     * - an empty array applies no filtering
     */
    matchAll?: LsFilter[],

    /**
     * RegEx to match for exclusion on any part of the full path for
     * each entry that is found whilst traversing the filesystem
     */
    exclude?: RegExp | RegExp[],

    /**
     * One or more regular expressions for folders to ignore. Ignored
     * paths will not be traversed during recursive operations.
     */
    doNotTraverse?: RegExp | RegExp[],
    /**
     * optional callback: if this is provided, you may suppress errors
     * whilst reading the filesystem, or re-throw them to stop traversal
     */
    onError?: ErrorHandler;

    /**
     * optional (defaults to false): typically if the target of an ls invocation
     * does not exist, you should get back an empty set of results (you could always
     * check on existence if you want to with folderExists), but if you really want
     * the ENOENT to bubble up, set this to true
     */
    throwOnMissingTarget?: boolean;

    /**
     * optional: when recurse is specified, traverse no deeper than
     * this into the filesystem
     */
    maxDepth?: number;

    /**
     * optional: to speed up recursive searches for single files,
     * bail out of recursion the moment a single match is found
     * for your filters (or the first item that's found, when no
     * filters are provided)
     */
    stopOnFirstMatch?: boolean;
}

function createPathFilter(opts: LsOptions): (relativePath: string) => boolean {
    const
        match = makeSafeArray(opts.match),
        matchAny = makeSafeArray(opts.matchAny),
        matchAll = makeSafeArray(opts.matchAll),
        excludes = makeSafeArray(opts.exclude);

    return (relativePath: string) => {
        const isMatch = (filter: LsFilter) => typeof filter === "function"
            ? filter(relativePath)
            : !!relativePath.match(filter);
        return (!match.length || match.some(isMatch)) &&
            (!matchAny.length || matchAny.some(isMatch)) &&
            matchAll.every(isMatch) &&
            !excludes.some(isMatch);
    };
}

function makeSafeArray<T>(items: T[] | T | undefined | null): T[] {
    if (!items) {
        return [];
    }
    return Array.isArray(items)
        ? items
        : [ items ];
}

const defaultLsOptions = {
    entities: FsEntities.all,
    throwOnMissingTarget: false
} as LsOptions;

export function lsSync(
    at: string,
    opts?: LsOptions
): string[] {
    const options = { ...defaultLsOptions, ...opts };
    const ignoreMissing = !options.throwOnMissingTarget;
    if (ignoreMissing) {
        const atExists = existsSync(at);
        if (!atExists) {
            return [];
        }
    }

    const { entities } = options;
    at = path.resolve(at);
    const isIncluded = createPathFilter(options);
    options.doNotTraverse = makeSafeArray(options.doNotTraverse);

    const tester = (fullPath: string) => {
        let accepted = true;
        if (entities !== FsEntities.all) {
            const isMatch = entities === FsEntities.files
                ? fileExistsSync : folderExistsSync;
            accepted = accepted && isMatch(fullPath)
        }
        return accepted && isIncluded(path.relative(at, fullPath));
    };

    const result = lsInternalSync(
        at,
        tester,
        options
    );
    return opts?.fullPaths
        ? result
        : result.map(r => path.relative(at, r));
}

export async function ls(
    at: string,
    opts?: LsOptions
): Promise<string[]> {
    const options = { ...defaultLsOptions, ...opts };
    const ignoreMissing = !options.throwOnMissingTarget;
    if (ignoreMissing) {
        const atExists = await exists(at);
        if (!atExists) {
            // prefer empty results over explosions
            return [];
        }
    }

    const { entities } = options;

    at = path.resolve(at);

    const isIncluded = createPathFilter(options);
    options.doNotTraverse = makeSafeArray(options.doNotTraverse);

    const tester = async (fullPath: string) => {
        let accepted = true;
        if (entities !== FsEntities.all) {
            const isMatch = entities === FsEntities.files
                ? fileExists : folderExists;
            accepted = accepted && await isMatch(fullPath)
        }
        return accepted && isIncluded(path.relative(at, fullPath));
    };

    const result = await lsInternal(
        at,
        tester,
        options
    );
    return opts?.fullPaths
        ? result
        : result.map(r => path.relative(at, r));
}

type PathTester = (at: string) => Promise<boolean>;
type SynchronousPathTester = (at: string) => boolean;

function lsInternalSync(
    at: string,
    tester: SynchronousPathTester,
    opts: LsOptions,
    currentDepth?: number
): string[] {
    if (currentDepth === undefined) {
        currentDepth = 0;
    }
    currentDepth++;
    const {
        maxDepth,
        onError,
        recurse,
        stopOnFirstMatch
    } = opts;
    if (maxDepth !== undefined && currentDepth > maxDepth) {
        return [];
    }

    try {
        const data = fs.readdirSync(at);
        const result: string[] = [];
        data.sort();
        const subFolders: string[] = [];
        for (const p of data) {
            const fullPath = prependAt(p);
            if (tester(fullPath)) {
                result.push(fullPath);
                if (stopOnFirstMatch) {
                    return result;
                }
            }
            if (!recurse) {
                continue;
            }
            // caller sanitises
            const noTraverse = opts.doNotTraverse as RegExp[];
            let skip = false;
            for (const re of noTraverse) {
                if (fullPath.match(re)) {
                    skip = true;
                    break;
                }
            }
            if (skip) {
                continue;
            }
            // even if tester fails, recurs on demand because test may
            // specifically knock out only stuff in the middle
            if (folderExistsSync(fullPath)) {
                subFolders.push(fullPath);
            }
        }
        for (const sub of subFolders) {
            const subs = lsInternalSync(
                sub,
                tester,
                opts,
                currentDepth
            );
            result.push.apply(result, subs);
        }
        result.sort();
        return result;
    } catch (e) {
        if (!onError) {
            throw e;
        }
        try {
            onError(e as Error);
            return [];
        } catch (e) {
            throw e;
        }
    }

    function prependAt(s: string): string {
        return path.join(at, s);
    }

}

function lsInternal(
    at: string,
    tester: PathTester,
    opts: LsOptions,
    currentDepth?: number
): Promise<string[]> {
    if (currentDepth === undefined) {
        currentDepth = 0;
    }
    currentDepth++;
    const {
        maxDepth,
        onError,
        recurse,
        stopOnFirstMatch
    } = opts;
    if (maxDepth !== undefined && currentDepth > maxDepth) {
        return Promise.resolve([]);
    }
    return new Promise(async (resolve, reject) => {
        fs.readdir(at, async (err, data: string[]) => {
            if (err) {
                if (!onError) {
                    return reject(err);
                }
                try {
                    await onError(err);
                    return resolve([]);
                } catch (e) {
                    return reject(e);
                }
            }
            const result: string[] = [];
            data.sort();
            const subFolders: string[] = [];
            for (const p of data) {
                const fullPath = prependAt(p);
                let accepted: boolean;
                try {
                    accepted = await tester(fullPath);
                } catch (e) {
                    // filter functions come from the caller & may throw
                    return reject(e);
                }
                if (accepted) {
                    result.push(fullPath);
                    if (stopOnFirstMatch) {
                        return resolve(result);
                    }
                }
                if (!recurse) {
                    continue;
                }
                // caller sanitises
                const noTraverse = opts.doNotTraverse as RegExp[];
                let skip = false;
                for (const re of noTraverse) {
                    if (fullPath.match(re)) {
                        skip = true;
                        break;
                    }
                }
                if (skip) {
                    continue;
                }
                // even if tester fails, recurs on demand because test may
                // specifically knock out only stuff in the middle
                if (await folderExists(fullPath)) {
                    subFolders.push(fullPath);
                }
            }
            for (const sub of subFolders) {
                let subs: string[];
                try {
                    subs = await lsInternal(
                        sub,
                        tester,
                        opts,
                        currentDepth
                    );
                } catch (e) {
                    return reject(e);
                }
                result.push.apply(result, subs);
            }
            result.sort();
            resolve(result);
        });
    });

    function prependAt(s: string): string {
        return path.join(at, s);
    }


}

const
    rmRetries = 50,
    rmRetryBackoff = 100; // gives up to 5 seconds, with 100ms backoff

export async function rm(at: string): Promise<void> {
    if (await fileExists(at)) {
        return retry(() => unlink(at), rmRetries, rmRetryBackoff);
    }
    if (await folderExists(at)) {
        return deltree(at);
    }
}

export function rmSync(at: string): void {
    if (!fs.rmSync) {
        throw new Error(`fs.rmSync is not supported in this version of node - at least v14 is required`);
    }
    if (folderExistsSync(at)) {
        rmdirSync(at, { retries: rmRetries, recurse: true });
        return;
    }
    if (!fileExistsSync(at)) {
        return;
    }
    fs.rmSync(at, { maxRetries: rmRetries });
}

export function rmdirSync(at: string, options?: RmOptions): void {
    if (!folderExistsSync(at)) {
        return;
    }
    const recursive = options?.recurse ?? false;
    const retries = options?.retries ?? rmRetries;
    fs.rmSync(
        at,
        {
            maxRetries: retries,
            recursive
        }
    );
}

async function deltree(at: string, retries: number = 10): Promise<void> {
    if (await folderExists(at)) {
        await new Promise(resolve => fs.rm(at, { recursive: true, maxRetries: retries }, resolve));
        return;
    }
    const opts: RmOptions = {
        recurse: true,
        retries: retries ?? 10
    };
    const contents = await ls(at, { recurse: true });
    contents.sort().reverse();
    for (const p of contents) {
        const fullPath = path.join(at, p);
        if (await folderExists(fullPath)) {
            await rmdir(fullPath, opts);
        } else {
            await rm(fullPath);
        }
    }
    await rmdir(at, opts);
}

export async function rename(
    at: string,
    to: string,
    force?: boolean
): Promise<void> {
    if (at === to) {
        return;
    }
    if (await exists(to)) {
        if (force) {
            await rm(to);
        } else {
            throw new Error(`target '${to}' already exists: specify force: true to overwrite`);
        }
    }
    return retry(
        () =>
            new Promise((resolve, reject) => {
                fs.rename(at, to, err => {
                    if (isENOENT(err)) {
                        return reject(new AbortRetriesError(
                            err.message,
                            err
                        ));
                    }
                    return err
                        ? reject(err)
                        : resolve();
                });
            }),
        10,
        500
    );
}

export interface CpOptions {
    onExisting?: CopyFileOptions,
    recurse?: boolean
}

export async function cp(
    src: string,
    dst: string,
    opts?: CpOptions
) {
    if (await fileExists(src)) {
        return await copyFile(src, dst, opts?.onExisting ?? CopyFileOptions.errorOnExisting);
    }
    const recurse = opts?.recurse ?? false;
    if (await folderExists(src) && !recurse) {
        return await mkdir(path.join(dst, path.basename(src)));
    }
    if (!fs.cp) {
        // older versions of node, eg 14, don't have fs.cp
        return await cpRecursiveManually(src, dst, opts);
    }

    const recursive = opts?.recurse ?? false;
    // squirrel-brained js devs can't respect a single flag
    // ( https://github.com/nodejs/node/issues/58947 )
    const errorOnExist = opts?.onExisting === undefined || opts?.onExisting === CopyFileOptions.errorOnExisting;
    const force = !errorOnExist;
    // node 14 (at least) doesn't have fs.cp
    return new Promise<void>((resolve, reject) => {
        fs.cp(
            src,
            dst,
            { recursive, errorOnExist, force },
            err => {
                return err
                    ? reject(err)
                    : resolve();
            });
    });
}

async function cpRecursiveManually(
    src: string,
    dst: string,
    opts?: CpOptions
): Promise<void> {
    return new Promise<void>(async (resolve, reject) => {
        try {
            const baseFolder = path.basename(src);
            await mkdir(path.join(dst, baseFolder));
            const srcContents = await ls(src, {
                fullPaths: false,
                recurse: true
            });
            // the in-place sort which returns the array always catches me by surprise
            const toCopy = srcContents.sort().reverse();
            for (const srcItem of toCopy) {
                await copyFile(
                    path.join(src, srcItem),
                    path.join(dst, srcItem),
                    opts?.onExisting ?? CopyFileOptions.errorOnExisting
                );
            }
            resolve();
        } catch (e) {
            reject(e);
        }
    });
}

const directorySeparators = new Set<string>([
    path.sep,
    "/",
    "\\"
]);

function stringify(value: string | undefined | null): string {
    if (value === undefined) {
        return "undefined";
    }
    if (value === null) {
        return "null";
    }
    return `'${value}'`;
}

function endsWithDirectorySeparatorChar(p: string): boolean {
    for (const item of directorySeparators) {
        if (p.endsWith(item)) {
            return true;
        }
    }
    return false;
}

function stripTrailingDirectorySeparatorCharsFrom(p: string): string {
    if (!p) {
        return `${p}`;
    }
    let result = p;
    do {
        for (const sep of directorySeparators) {
            if (result.endsWith(sep)) {
                result = result.slice(0, result.length - sep.length);
            }
        }
    } while (endsWithDirectorySeparatorChar(result));
    return result;
}

export async function copyFile(
    src: string,
    target: string,
    options?: CopyFileOptions
): Promise<void> {
    if (!target) {
        throw new Error(`target not specified (received: ${stringify(target)})`);
    }
    options = options ?? CopyFileOptions.errorOnExisting;
    if (!(await fileExists(src))) {
        throw new Error(`file not found at '${src}'`);
    }
    if (endsWithDirectorySeparatorChar(target)) {
        const toCreate = stripTrailingDirectorySeparatorCharsFrom(target);
        await mkdir(toCreate);
        target = toCreate;
    }
    if (await folderExists(target)) {
        const container = path.basename(src);
        target = path.join(target, container);
    }
    if (options !== CopyFileOptions.overwriteExisting &&
        await fileExists(target)) {
        throw new Error(`target already exists at '${target}'`);
    }
    const targetBase = dirName(target);
    if (!(await folderExists(targetBase))) {
        await mkdir(targetBase);
    }
    return new Promise((resolve, reject) => {
        fs.copyFile(src, target, err => {
            return err
                ? reject(err)
                : resolve();
        });
    });
}

export function findHomeFolder(): string {
    const
        environmentVariable = os.platform() === "win32"
            ? "USERPROFILE"
            : "HOME",
        result = process.env[environmentVariable];
    if (!result) {
        throw new Error(`Unable to determine user home folder (searched environment variable: ${environmentVariable}`);
    }
    return result;
}

export function resolveHomePath(relative: string): string {
    const home = findHomeFolder();
    return path.join(home, relative);
}

export async function chmod(
    at: string,
    mode: string | number
): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        fs.chmod(at, mode, (err) => {
            if (err) {
                return reject(err);
            }
            resolve();
        });
    });
}

export function chmodSync(
    at: string,
    mode: string | number
): void {
    fs.chmodSync(at, mode);
}

export enum CopyFileOptions {
    errorOnExisting,
    overwriteExisting
}

class AbortRetriesError
    extends Error {
    error: Error;

    constructor(
        message: string,
        error: Error
    ) {
        super(message);
        this.error = error;
    }
}

export type AsyncAction = () => Promise<void>;

export async function retry(
    action: AsyncAction,
    attempts: number,
    backoffMs: number
) {
    const limit = attempts + 1; // allow 0 for retries to mean "do it once, don't retry"
    for (let i = 0; i < limit; i++) {
        try {
            await action();
            return;
        } catch (e) {
            if (e instanceof AbortRetriesError) {
                throw e.error;
            }
            console.error(e);
            if (i === limit - 1) {
                throw e;
            }
            await sleep(backoffMs);
        }
    }
}

function sleep(ms: number) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

function unlink(at: string): Promise<void> {
    return new Promise((resolve, reject) => {
        fs.unlink(at, err => {
            if (isENOENT(err)) {
                resolve();
            }
            return err ? reject(err) : resolve();
        });
    });
}

export interface RmOptions {
    recurse?: boolean;
    retries?: number
}

export async function rmdir(at: string, options?: RmOptions): Promise<void> {
    const opts = options ?? {} as RmOptions;
    const retries = opts.retries ?? rmRetries;
    await retry(() => rmdirInternal(at, opts), retries, rmRetryBackoff);
}

function isENOENT(err: NodeJS.ErrnoException | null): err is NodeJS.ErrnoException {
    return !!err && err.code === "ENOENT";
}

function rmdirInternal(at: string, opts: RmOptions): Promise<void> {
    return new Promise((resolve, reject) => {
        const recursive = opts?.recurse ?? false;
        if (recursive) {
            // another great choice by squirrel-brained js devs:
            // - rmdir recursive is deprecated
            // - deprecation notice says to use rm and set recursive (works on a folder)
            // - but rm on a folder without recursive fails with EISDIR (is a folder)
            //   - duh.
            fs.rm(at, { recursive }, err => {
                if (isENOENT(err)) {
                    resolve();
                }
                return err
                    ? reject(err)
                    : resolve();
            });
        } else {
            fs.rmdir(at, err => {
                if (isENOENT(err)) {
                    resolve();
                }
                return err
                    ? reject(err)
                    : resolve();
            });
        }
    });
}

export interface ReadJsonOptions {
    throw?: boolean;
}

const defaultReadJsonOptions: ReadJsonOptions = {
    throw: false
}

export async function readJson<T>(
    filePath: string,
    opts?: ReadJsonOptions
): Promise<T | undefined | null> {
    const options = {
        ...defaultReadJsonOptions,
        ...opts
    };
    if (!await fileExists(filePath)) {
        if (options.throw) {
            throw new Error(
                `file not found: ${filePath}`
            );
        }
        return undefined;
    }
    let contents: string;
    try {
        contents = await readTextFile(filePath)
    } catch (e: any) {
        if (options.throw) {
            throw new Error(
                `unable to read file at '${filePath}': ${e}`
            );
        }
        return undefined;
    }

    try {
        return JSON.parse(contents) as T
    } catch (e: any) {
        if (options.throw) {
            throw new Error(
                `invalid json in file '${filePath}': ${e}`
            );
        }
        return null;
    }
}

export function readJsonSync<T>(
    filePath: string,
    opts?: ReadJsonOptions
): T | undefined | null {
    const options = {
        ...defaultReadJsonOptions,
        ...opts
    };
    if (!fileExistsSync(filePath)) {
        if (options.throw) {
            throw new Error(
                `file not found: ${filePath}`
            );
        }
        return undefined;
    }
    let contents: string;
    try {
        contents = readTextFileSync(filePath)
    } catch (e: any) {
        if (options.throw) {
            throw new Error(
                `unable to read file at '${filePath}': ${e}`
            );
        }
        return undefined;
    }

    try {
        return JSON.parse(contents) as T
    } catch (e: any) {
        if (options.throw) {
            throw new Error(
                `invalid json in file '${filePath}': ${e}`
            );
        }
        return null;
    }
}

export async function touch(filePath: string): Promise<void> {
    if (await fileExists(filePath)) {
        const st = await stat(filePath);
        if (!st) {
            throw new Error(`Unable to stat the file at: '${filePath}'`);
        }
        return new Promise((resolve, reject) => {
            fs.utimes(filePath, st.ctimeMs / 1000, new Date(), err => {
                return err
                    ? reject(err)
                    : resolve()
            });
        });
    } else {
        await writeFile(filePath, "");
    }
}

export function touchSync(filePath: string): void {
    if (fileExistsSync(filePath)) {
        const st = statSync(filePath);
        if (!st) {
            throw new Error(`Unable to stat the file at: '${filePath}'`);
        }
        fs.utimesSync(filePath, st.ctimeMs / 1000, new Date());
    } else {
        writeFileSync(filePath, "");
    }
}

export type StringOrArrayOfString = string | string[];

export function joinPath(...parts: StringOrArrayOfString[]): string {
    const collected: string[] = [];
    for (const part of parts) {
        if (Array.isArray(part)) {
            collected.push(...part);
        } else {
            collected.push(part);
        }
    }
    return path.join(...collected);
}

export function fileName(filePath: string): string {
    return path.basename(filePath);
}

export const baseName = fileName;

export function folderName(filePath: string): string {
    return path.dirname(filePath);
}

export const dirName = folderName;
