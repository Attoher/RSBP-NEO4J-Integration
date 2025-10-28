// test-new-password.js
const neo4j = require('neo4j-driver');

async function testConnection() {
    const uri = "neo4j+s://c5ac7dd8.databases.neo4j.io";
    const username = "neo4j";
    const password = "Wn49cJt5TyXAtieXMuovhJxpIa68qAbd2loWV17pNNQ";
    
    console.log('🔗 Testing with NEW password...');
    
    try {
        const driver = neo4j.driver(
            uri, 
            neo4j.auth.basic(username, password),
            {
                connectionAcquisitionTimeout: 60000,
                maxConnectionPoolSize: 50
            }
        );
        
        const session = driver.session();
        
        // Test 1: Basic connection
        console.log('⏳ Testing basic connection...');
        const test1 = await session.run('RETURN "AuraDB Connected!" as message');
        console.log('✅', test1.records[0].get('message'));
        
        // Test 2: Create sample data
        console.log('⏳ Creating test node...');
        await session.run('CREATE (t:Test {name: "Connection Test", timestamp: datetime()})');
        
        // Test 3: Verify creation
        const result = await session.run('MATCH (t:Test) RETURN t.name as name, t.timestamp as timestamp');
        console.log('✅ Test node created:', result.records[0].get('name'));
        
        // Clean up
        await session.run('MATCH (t:Test) DELETE t');
        
        await session.close();
        await driver.close();
        
        console.log('🎉 CONNECTION SUCCESSFUL! Ready to build Movie Knowledge Graph!');
        
    } catch (error) {
        console.error('❌ Connection FAILED:');
        console.error('Error:', error.message);
        console.error('Code:', error.code);
    }
}

testConnection();