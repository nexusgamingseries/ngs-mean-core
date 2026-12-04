const mongoose = require('mongoose');
const cluster = require('cluster');

const role = cluster.isPrimary ? 'background' : 'web';

function connectionInfo() {
    return {
        role,
        pid: process.pid,
        state: mongoose.STATES[mongoose.connection.readyState]
    };
}

function reportMongoError(operation, error) {
    // Driver messages can include credentials. Extract only known diagnostics.
    const servers = error.reason?.servers;
    const server = servers instanceof Map &&
        Array.from(servers.values()).find(entry => entry.error);
    const cause = server?.error || error.cause || error;
    const networkCode = /\b(ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|ENOTFOUND|ECONNRESET|EAI_AGAIN|ERR_SSL_[A-Z_]+)\b/.exec(
        [cause.message, error.message, cause.cause?.message].join(' ')
    );
    console.error(operation, JSON.stringify({
        ...connectionInfo(),
        name: error.name,
        cause: cause.name,
        code: cause.code || cause.cause?.code || networkCode?.[0] || error.code,
        bufferedTimeout: /buffering timed out/.test(error.message)
    }));
}

async function connectMongo() {
    const started = Date.now();
    const connection = mongoose.connection;
    process.on('uncaughtExceptionMonitor', (error, origin) => {
        if (error?.name?.includes('Mongo') || error?.name?.includes('Mongoose')) {
            reportMongoError('Fatal MongoDB error (' + origin + ')', error);
        }
    });
    const pending = setTimeout(() => {
        console.warn('MongoDB still connecting after 5s', JSON.stringify(connectionInfo()));
    }, 5000);
    pending.unref();
    connection.on('disconnected', () => console.warn('MongoDB disconnected', JSON.stringify(connectionInfo())));
    connection.on('reconnected', () => console.log('MongoDB reconnected', JSON.stringify(connectionInfo())));
    connection.on('error', error => reportMongoError('MongoDB connection error', error));
    console.log('MongoDB connecting', JSON.stringify({
        ...connectionInfo(),
        uriConfigured: Boolean(process.env.mongoURI)
    }));
    try {
        await mongoose.connect(process.env.mongoURI);
        console.log('MongoDB connected', JSON.stringify({
            ...connectionInfo(),
            elapsedMs: Date.now() - started
        }));
    } catch (error) {
        reportMongoError('MongoDB connection failed', error);
        throw error;
    } finally {
        clearTimeout(pending);
    }
}

module.exports = { connectMongo, reportMongoError };
