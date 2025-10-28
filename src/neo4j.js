// neo4j.js
const neo4j = require('neo4j-driver');

class Neo4jManager {
    constructor() {
        this.driver = null;
        this.session = null;
    }

    async connect(uri, username, password, database = 'neo4j') {
        try {
            console.log('🔗 Attempting to connect to AuraDB...');
            console.log('URI:', uri);
            console.log('Username:', username);
            console.log('Database:', database);

            // Close existing connection
            if (this.driver) {
                await this.driver.close();
            }

            // Create new connection with AuraDB configuration
            this.driver = neo4j.driver(
                uri, 
                neo4j.auth.basic(username, password),
                {
                    maxConnectionLifetime: 3 * 60 * 60 * 1000,
                    maxConnectionPoolSize: 50,
                    connectionAcquisitionTimeout: 60000,
                    disableLosslessIntegers: true,
                    useBigInt: false
                }
            );
            
            // Verify connection with a simple query
            this.session = this.driver.session({ database });
            const testResult = await this.session.run('RETURN 1 as test');
            
            console.log('✅ Connection test successful:', testResult.records[0].get('test'));
            console.log('✅ Successfully connected to Neo4j AuraDB');
            
            return true;
        } catch (error) {
            console.error('❌ Neo4j AuraDB connection error:', error.message);
            console.error('Error code:', error.code);
            console.error('Error details:', error);
            
            // Provide more specific error messages
            if (error.code === 'Neo.ClientError.Security.Unauthorized') {
                throw new Error('Authentication failed. Please check your username and password.');
            } else if (error.message.includes('getaddrinfo')) {
                throw new Error('Cannot connect to AuraDB. Check your internet connection and URI.');
            } else {
                throw new Error(`Connection failed: ${error.message}`);
            }
        }
    }

    async runQuery(query, params = {}, database = 'neo4j') {
        let session = null;
        try {
            if (!this.driver) {
                throw new Error('Not connected to Neo4j. Please connect first.');
            }

            console.log('📝 Executing query:', query);
            
            // Create a new session for each query
            session = this.driver.session({ database });
            const result = await session.run(query, params);
            
            // Format result dengan handle BigInt
            const formattedResult = {
                records: result.records.map(record => {
                    const obj = {};
                    record.keys.forEach(key => {
                        obj[key] = this.formatValue(record.get(key));
                    });
                    return obj;
                }),
                summary: {
                    query: result.summary.query.text,
                    counters: result.summary.counters,
                    resultAvailableAfter: result.summary.resultAvailableAfter,
                    resultConsumedAfter: result.summary.resultConsumedAfter
                }
            };
            
            console.log('✅ Query executed successfully, records:', formattedResult.records.length);
            return formattedResult;
        } catch (error) {
            console.error('❌ Query execution error:', error.message);
            throw new Error(`Query failed: ${error.message}`);
        } finally {
            // Always close the session
            if (session) {
                await session.close();
            }
        }
    }

    formatValue(value) {
        // Handle Neo4j integers - convert to regular number
        if (neo4j.isInt(value)) {
            return value.toNumber();
        }
        
        // Handle nodes
        if (value && typeof value === 'object' && value.identity !== undefined) {
            const properties = {};
            Object.keys(value.properties).forEach(key => {
                properties[key] = this.formatValue(value.properties[key]);
            });
            return {
                identity: value.identity.toString(),
                labels: value.labels,
                properties: properties
            };
        }
        
        // Handle relationships
        if (value && typeof value === 'object' && value.start !== undefined) {
            return {
                type: value.type,
                start: value.start.toString(),
                end: value.end.toString(),
                properties: this.formatValue(value.properties)
            };
        }
        
        // Handle regular objects
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            const formatted = {};
            Object.keys(value).forEach(key => {
                formatted[key] = this.formatValue(value[key]);
            });
            return formatted;
        }
        
        // Handle arrays
        if (Array.isArray(value)) {
            return value.map(item => this.formatValue(item));
        }
        
        // Handle BigInt secara explicit
        if (typeof value === 'bigint') {
            return Number(value);
        }
        
        // Return primitive values as-is
        return value;
    }

    async initSampleData() {
        console.log('🎬 Initializing sample data in AuraDB...');
        
        try {
            // Clear existing data
            await this.runQuery('MATCH (n) DETACH DELETE n');
            console.log('✅ Cleared existing data');
            
            // Create movies - menggunakan film yang lebih realistis
            const movies = [
                { title: 'Inception', year: 2010 },
                { title: 'Interstellar', year: 2014 },
                { title: 'Django Unchained', year: 2012 }
            ];
            
            for (const movie of movies) {
                await this.runQuery(
                    'CREATE (m:Movie {title: $title, year: $year}) RETURN m.title as title',
                    movie
                );
            }
            console.log('✅ Created 3 movies');
            
            // Create actors - aktor yang sesuai dengan filmnya
            const actors = [
                'Leonardo DiCaprio',
                'Joseph Gordon-Levitt', 
                'Matthew McConaughey',
                'Anne Hathaway',
                'Jamie Foxx'
            ];
            
            for (const actor of actors) {
                await this.runQuery(
                    'CREATE (a:Actor {name: $name}) RETURN a.name as name',
                    { name: actor }
                );
            }
            console.log('✅ Created 5 actors');
            
            // Create directors
            const directors = [
                'Christopher Nolan',
                'Quentin Tarantino'
            ];
            
            for (const director of directors) {
                await this.runQuery(
                    'CREATE (d:Director {name: $name}) RETURN d.name as name',
                    { name: director }
                );
            }
            console.log('✅ Created 2 directors');
            
            // Create ACTED_IN relationships - lebih realistis
            const actedInRelationships = [
                // Inception cast
                { actor: 'Leonardo DiCaprio', movie: 'Inception', role: 'Dom Cobb' },
                { actor: 'Joseph Gordon-Levitt', movie: 'Inception', role: 'Arthur' },
                
                // Interstellar cast
                { actor: 'Matthew McConaughey', movie: 'Interstellar', role: 'Cooper' },
                { actor: 'Anne Hathaway', movie: 'Interstellar', role: 'Dr. Amelia Brand' },
                
                // Django Unchained cast
                { actor: 'Leonardo DiCaprio', movie: 'Django Unchained', role: 'Calvin Candie' },
                { actor: 'Jamie Foxx', movie: 'Django Unchained', role: 'Django' }
            ];
            
            for (const rel of actedInRelationships) {
                await this.runQuery(
                    `MATCH (a:Actor {name: $actor}), (m:Movie {title: $movie})
                    CREATE (a)-[:ACTED_IN {role: $role}]->(m)
                    RETURN a.name as actor, m.title as movie, $role as role`,
                    rel
                );
            }
            console.log('✅ Created ACTED_IN relationships');
            
            // Create DIRECTED relationships
            const directedRelationships = [
                // Christopher Nolan movies
                { director: 'Christopher Nolan', movie: 'Inception' },
                { director: 'Christopher Nolan', movie: 'Interstellar' },
                
                // Quentin Tarantino movies
                { director: 'Quentin Tarantino', movie: 'Django Unchained' }
            ];
            
            for (const rel of directedRelationships) {
                await this.runQuery(
                    `MATCH (d:Director {name: $director}), (m:Movie {title: $movie})
                    CREATE (d)-[:DIRECTED]->(m)
                    RETURN d.name as director, m.title as movie`,
                    rel
                );
            }
            console.log('✅ Created DIRECTED relationships');
            
            console.log('🎉 Sample data initialization completed successfully!');
            
            // Tampilkan summary data yang dibuat
            const movieCount = await this.runQuery('MATCH (m:Movie) RETURN count(m) as count');
            const actorCount = await this.runQuery('MATCH (a:Actor) RETURN count(a) as count');
            const directorCount = await this.runQuery('MATCH (d:Director) RETURN count(d) as count');
            const actedInCount = await this.runQuery('MATCH ()-[r:ACTED_IN]->() RETURN count(r) as count');
            const directedCount = await this.runQuery('MATCH ()-[r:DIRECTED]->() RETURN count(r) as count');
            
            console.log('📊 Data Summary:');
            console.log(`   Movies: ${movieCount.records[0].count}`);
            console.log(`   Actors: ${actorCount.records[0].count}`);
            console.log(`   Directors: ${directorCount.records[0].count}`);
            console.log(`   ACTED_IN relationships: ${actedInCount.records[0].count}`);
            console.log(`   DIRECTED relationships: ${directedCount.records[0].count}`);
            
            // Test the queries to make sure they work
            console.log('🔍 Testing queries...');
            
            // Query 1: Find all actors in "Inception"
            const inceptionActors = await this.runQuery(
                'MATCH (a:Actor)-[:ACTED_IN]->(m:Movie {title: "Inception"}) RETURN a.name AS actor'
            );
            console.log('✅ Query 1 - Actors in Inception:', inceptionActors.records.map(r => r.actor));
            
            // Query 2: Find movies directed by Christopher Nolan
            const nolanMovies = await this.runQuery(
                'MATCH (d:Director {name: "Christopher Nolan"})-[:DIRECTED]->(m:Movie) RETURN m.title AS title'
            );
            console.log('✅ Query 2 - Nolan movies:', nolanMovies.records.map(r => r.title));
            
            // Query 3: Find co-stars of Leonardo DiCaprio
            const dicaprioCoStars = await this.runQuery(
                `MATCH (leo:Actor {name: "Leonardo DiCaprio"})-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(coStar:Actor)
                WHERE leo <> coStar 
                RETURN DISTINCT coStar.name AS coStar, m.title AS movie`
            );
            console.log('✅ Query 3 - DiCaprio co-stars:', dicaprioCoStars.records.map(r => `${r.coStar} (${r.movie})`));
            
        } catch (error) {
            console.error('❌ Error during sample data initialization:', error);
            throw error;
        }
    }

    async close() {
        try {
            if (this.session) {
                await this.session.close();
                this.session = null;
            }
            if (this.driver) {
                await this.driver.close();
                this.driver = null;
            }
            console.log('🔒 Neo4j AuraDB connection closed');
        } catch (error) {
            console.error('Error closing Neo4j AuraDB connection:', error);
        }
    }

    async createConstraints() {
        try {
            console.log('🔧 Creating constraints for better performance...');
            
            const constraints = [
                'CREATE CONSTRAINT movie_title IF NOT EXISTS FOR (m:Movie) REQUIRE m.title IS UNIQUE',
                'CREATE CONSTRAINT actor_name IF NOT EXISTS FOR (a:Actor) REQUIRE a.name IS UNIQUE', 
                'CREATE CONSTRAINT director_name IF NOT EXISTS FOR (d:Director) REQUIRE d.name IS UNIQUE'
            ];

            for (const constraint of constraints) {
                try {
                    await this.runQuery(constraint);
                    console.log(`✅ Constraint created: ${constraint}`);
                } catch (error) {
                    console.log(`ℹ️  Constraint may already exist: ${error.message}`);
                }
            }
        } catch (error) {
            console.log('ℹ️  Constraints creation skipped:', error.message);
        }
    }
}

module.exports = new Neo4jManager();