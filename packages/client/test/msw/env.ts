/**
 * MSW environment. happy-dom has `location` `about:blank`, which is not a
 * base URL. Import this module before any `src/**` module: `api()` reads
 * `API_HOST` once on load.
 */

const isString = (a: unknown): a is string => typeof a === 'string';

export const API_HOST = 'http://localhost';

process.env.API_HOST = API_HOST;

export const apiURL = (path: string) => `${API_HOST}/api/v1${path}`;

const fetchLog = RegExp(`^(GET|POST|PATCH|PUT|DELETE) ${API_HOST}\\S* \\d{3} \\(.+\\)$`);
const isMockedFetchLog = (a: unknown) => isString(a) && fetchLog.test(a);

const {error} = console;

// happy-dom logs every non-ok fetch response with a single `console.error`
// string, mimicking a browser's network tab. The MSW handlers below answer
// 404s and 500s on purpose to test error handling, so those logs are
// expected noise, not failures: silence only the ones for our own mocked
// API host.
console.error = (...args: unknown[]) => {
    if (args.length === 1 && isMockedFetchLog(args[0]))
        return;
    
    error(...args);
};
