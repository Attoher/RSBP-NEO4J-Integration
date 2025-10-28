// app.js
require('dotenv').config({ path: './.env' });
const express = require('express');
const cors = require('cors');
const path = require('path');
const neo4j = require('./neo4j');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from public folder (satu level di atas src)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Auto-connect to AuraDB on startup
async function initializeDatabase() {
    try {
        const { NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE } = process.env;
        
        console.log('🚀 Starting AuraDB connection...');
        console.log('Environment variables:', {
            URI: NEO4J_URI ? '✓ Set' : '✗ Missing',
            USERNAME: NEO4J_USERNAME ? '✓ Set' : '✗ Missing',
            PASSWORD: NEO4J_PASSWORD ? '✓ Set' : '✗ Missing',
            DATABASE: NEO4J_DATABASE ? '✓ Set' : '✗ Missing'
        });
        
        if (!NEO4J_URI || !NEO4J_USERNAME || !NEO4J_PASSWORD) {
            console.log('❌ Missing environment variables. Please check your .env file');
            return false;
        }
        
        await neo4j.connect(NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE || 'neo4j');
        
        await neo4j.createConstraints();
        
        console.log('✅ Successfully connected to Neo4j AuraDB and created constraints');
        return true;
    } catch (error) {
        console.error('❌ Failed to connect to Neo4j AuraDB:', error.message);
        console.log('💡 You can still connect manually through the web interface');
        return false;
    }
}

// Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ==================== API ROUTES ====================

// Connection management
app.post('/api/connect', async (req, res) => {
    try {
        const { uri, username, password, database = 'neo4j' } = req.body;
        
        if (!uri || !username || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'URI, username, and password are required' 
            });
        }
        
        await neo4j.connect(uri, username, password, database);
        res.json({ 
            success: true, 
            message: 'Connected to Neo4j AuraDB successfully' 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
});

// Create entities
app.post('/api/create-movie', async (req, res) => {
    try {
        const { title, year } = req.body;
        
        if (!title || !year) {
            return res.status(400).json({
                success: false,
                message: 'Title and year are required'
            });
        }
        
        const result = await neo4j.runQuery(
            'CREATE (m:Movie {title: $title, year: $year}) RETURN m.title as title, m.year as year',
            { title, year: parseInt(year) }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/create-actor', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Actor name is required'
            });
        }
        
        const result = await neo4j.runQuery(
            'CREATE (a:Actor {name: $name}) RETURN a.name as name',
            { name }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/create-director', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Director name is required'
            });
        }
        
        const result = await neo4j.runQuery(
            'CREATE (d:Director {name: $name}) RETURN d.name as name',
            { name }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Create relationships
app.post('/api/create-acted-in', async (req, res) => {
    try {
        const { actor, movie, role } = req.body;
        
        if (!actor || !movie) {
            return res.status(400).json({
                success: false,
                message: 'Actor and movie are required'
            });
        }
        
        const result = await neo4j.runQuery(
            `MATCH (a:Actor {name: $actor}), (m:Movie {title: $movie})
             CREATE (a)-[:ACTED_IN {role: $role}]->(m)
             RETURN a.name as actor, m.title as movie, $role as role`,
            { actor, movie, role: role || 'unknown' }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/create-directed', async (req, res) => {
    try {
        const { director, movie } = req.body;
        
        if (!director || !movie) {
            return res.status(400).json({
                success: false,
                message: 'Director and movie are required'
            });
        }
        
        const result = await neo4j.runQuery(
            `MATCH (d:Director {name: $director}), (m:Movie {title: $movie})
             CREATE (d)-[:DIRECTED]->(m)
             RETURN d.name as director, m.title as movie`,
            { director, movie }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get data for dropdowns
app.get('/api/get-actors', async (req, res) => {
    try {
        const result = await neo4j.runQuery('MATCH (a:Actor) RETURN a.name as name ORDER BY a.name');
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/get-movies', async (req, res) => {
    try {
        const result = await neo4j.runQuery('MATCH (m:Movie) RETURN m.title as title ORDER BY m.title');
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/get-directors', async (req, res) => {
    try {
        const result = await neo4j.runQuery('MATCH (d:Director) RETURN d.name as name ORDER BY d.name');
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Query execution
app.post('/api/query', async (req, res) => {
    try {
        const { query } = req.body;
        
        if (!query) {
            return res.status(400).json({
                success: false,
                message: 'Query is required'
            });
        }
        
        const result = await neo4j.runQuery(query);
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Initialize sample data
app.post('/api/init-sample-data', async (req, res) => {
    try {
        await neo4j.initSampleData();
        res.json({ success: true, message: 'Sample data initialized successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Health check
app.get('/api/health', async (req, res) => {
    try {
        const result = await neo4j.runQuery('RETURN "AuraDB is connected" as status');
        res.json({ 
            success: true, 
            message: 'AuraDB connection is healthy',
            data: result 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: 'AuraDB connection failed',
            error: error.message 
        });
    }
});

// Get all data (for debugging)
app.get('/api/get-all-data', async (req, res) => {
    try {
        const result = await neo4j.runQuery(`
            MATCH (n) 
            OPTIONAL MATCH (n)-[r]->(m)
            RETURN n, r, m
            LIMIT 50
        `);
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Clear all data
app.post('/api/clear-data', async (req, res) => {
    try {
        const result = await neo4j.runQuery('MATCH (n) DETACH DELETE n');
        res.json({ 
            success: true, 
            message: 'All data cleared successfully',
            data: result 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get database info
app.get('/api/database-info', async (req, res) => {
    try {
        const nodes = await neo4j.runQuery(`
            CALL db.labels() YIELD label
            RETURN label, 
                   "MATCH (n:" + label + ") RETURN count(n) AS count" AS countQuery
        `);
        
        const relationships = await neo4j.runQuery(`
            CALL db.relationshipTypes() YIELD relationshipType
            RETURN relationshipType,
                   "MATCH ()-[r:" + relationshipType + "]-() RETURN count(r) AS count" AS countQuery
        `);
        
        res.json({ 
            success: true, 
            data: {
                nodes: nodes.records,
                relationships: relationships.records
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// 404 handler for other routes - serve index.html for SPA
app.use('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, async () => {
    console.log(`🎬 Movie Knowledge Graph Server running on http://localhost:${PORT}`);
    console.log(`🔗 Attempting to connect to Neo4j AuraDB...`);
    
    // Initialize database connection (non-blocking)
    initializeDatabase().then(success => {
        if (success) {
            console.log('🚀 Application ready with AuraDB connection!');
            console.log('📊 Available API endpoints:');
            console.log('   POST /api/connect');
            console.log('   POST /api/create-movie');
            console.log('   POST /api/create-actor');
            console.log('   POST /api/create-director');
            console.log('   POST /api/create-acted-in');
            console.log('   POST /api/create-directed');
            console.log('   GET  /api/get-actors');
            console.log('   GET  /api/get-movies');
            console.log('   GET  /api/get-directors');
            console.log('   POST /api/query');
            console.log('   POST /api/init-sample-data');
            console.log('   GET  /api/health');
            console.log('   GET  /api/get-all-data');
            console.log('   POST /api/clear-data');
            console.log('   GET  /api/database-info');
        } else {
            console.log('⚠️  Application ready, but AuraDB connection failed. Connect manually via UI.');
        }
    });
});