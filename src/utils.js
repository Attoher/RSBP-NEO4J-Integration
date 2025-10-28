// Utility functions

function formatNeo4jResult(result) {
    if (!result || !result.records) {
        return [];
    }
    
    return result.records.map(record => {
        const obj = {};
        record.keys.forEach(key => {
            obj[key] = record.get(key);
        });
        return obj;
    });
}

function validateConnectionParams(uri, username, password) {
    const errors = [];
    
    if (!uri) {
        errors.push('URI is required');
    }
    
    if (!username) {
        errors.push('Username is required');
    }
    
    if (!password) {
        errors.push('Password is required');
    }
    
    if (uri && !uri.startsWith('bolt://')) {
        errors.push('URI must start with bolt://');
    }
    
    return errors;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
    formatNeo4jResult,
    validateConnectionParams,
    sleep
};