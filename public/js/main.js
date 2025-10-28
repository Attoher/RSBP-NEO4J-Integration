// main.js
// Global variables
let isConnected = false;

// DOM elements
const connectBtn = document.getElementById('connectBtn');
const connectionStatus = document.getElementById('connectionStatus');
const createMovieBtn = document.getElementById('createMovieBtn');
const createActorBtn = document.getElementById('createActorBtn');
const createDirectorBtn = document.getElementById('createDirectorBtn');
const createActedInBtn = document.getElementById('createActedInBtn');
const createDirectedBtn = document.getElementById('createDirectedBtn');
const queryActorsInInception = document.getElementById('queryActorsInInception');
const queryNolanMovies = document.getElementById('queryNolanMovies');
const queryDiCaprioCoStars = document.getElementById('queryDiCaprioCoStars');
const executeCustomQuery = document.getElementById('executeCustomQuery');
const initSampleDataBtn = document.getElementById('initSampleDataBtn');
const queryResults = document.getElementById('queryResults');

// Auto-connect on page load
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🎬 Movie Knowledge Graph initialized');
    
    enableAllButtons(false);
    
    await tryAutoConnect();
});

async function tryAutoConnect() {
    const uri = document.getElementById('uri').value;
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (uri && username && password) {
        console.log('🔄 Attempting auto-connect...');
        await connectToDatabase(uri, username, password);
    } else {
        console.log('⚠️ Auto-connect skipped: Missing credentials');
        setConnectionStatus('disconnected', 'Please enter credentials');
    }
}

async function connectToDatabase(uri, username, password) {
    try {
        setConnectionStatus('connecting', 'Connecting...');
        connectBtn.disabled = true;
        connectBtn.textContent = 'Connecting...';
        
        const response = await fetch('/api/connect', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ uri, username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            setConnectionStatus('connected', 'Connected');
            isConnected = true;
            showAlert('✅ Successfully connected to Neo4j AuraDB!', 'success');
            await refreshDropdowns();
            
            enableAllButtons(true);
        } else {
            setConnectionStatus('disconnected', 'Connection Failed');
            showAlert(`❌ Connection failed: ${data.message}`, 'danger');
            enableAllButtons(false);
        }
    } catch (error) {
        console.error('Connection error:', error);
        setConnectionStatus('disconnected', 'Connection Failed');
        showAlert(`❌ Connection error: ${error.message}`, 'danger');
        enableAllButtons(false);
    } finally {
        connectBtn.disabled = false;
        connectBtn.textContent = 'Connect to AuraDB';
    }
}

// Connection management
connectBtn.addEventListener('click', async () => {
    const uri = document.getElementById('uri').value;
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (!uri || !username || !password) {
        showAlert('❌ Please fill in all connection details', 'danger');
        return;
    }
    
    await connectToDatabase(uri, username, password);
});

function enableAllButtons(enable) {
    const buttons = [
        createMovieBtn, createActorBtn, createDirectorBtn,
        createActedInBtn, createDirectedBtn, queryActorsInInception,
        queryNolanMovies, queryDiCaprioCoStars, executeCustomQuery,
        initSampleDataBtn
    ];
    
    buttons.forEach(btn => {
        if (btn) {
            btn.disabled = !enable;
            if (enable) {
                btn.classList.remove('btn-secondary');
                if (btn.id.includes('create') || btn.id.includes('init')) {
                    btn.classList.add('btn-primary');
                } else if (btn.id.includes('query')) {
                    btn.classList.add('btn-success');
                }
            } else {
                btn.classList.remove('btn-primary', 'btn-success');
                btn.classList.add('btn-secondary');
            }
        }
    });
    
    if (!enable) {
        setConnectionStatus('disconnected', 'Disconnected');
        isConnected = false;
        
        clearDropdowns();
    } else {
        setConnectionStatus('connected', 'Connected');
        isConnected = true;
    }
}

function clearDropdowns() {
    const dropdowns = ['actorSelect', 'movieSelect', 'directedMovieSelect', 'directorSelect'];
    dropdowns.forEach(id => {
        const dropdown = document.getElementById(id);
        if (dropdown) {
            dropdown.innerHTML = '<option value="">Select ' + id.replace('Select', '').replace(/([A-Z])/g, ' $1').trim() + '</option>';
        }
    });
}

// Create entities
createMovieBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const title = document.getElementById('movieTitle').value;
    const year = document.getElementById('movieYear').value;
    
    if (!title || !year) {
        showAlert('⚠️ Please enter both title and year', 'warning');
        return;
    }
    
    try {
        createMovieBtn.disabled = true;
        createMovieBtn.textContent = 'Creating...';
        
        const response = await fetch('/api/create-movie', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ title, year: parseInt(year) })
        });
        
        const data = await response.json();
        console.log('Create movie response:', data);
        
        if (data.success) {
            showAlert(`✅ Movie "${title}" created successfully!`, 'success');
            document.getElementById('movieTitle').value = '';
            document.getElementById('movieYear').value = '';
            await refreshDropdowns();
        } else {
            showAlert(`❌ Error creating movie: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error creating movie:', error);
        showAlert(`❌ Error creating movie: ${error.message}`, 'danger');
    } finally {
        createMovieBtn.disabled = false;
        createMovieBtn.textContent = 'Create Movie';
    }
});

createActorBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const name = document.getElementById('actorName').value;
    
    if (!name) {
        showAlert('⚠️ Please enter actor name', 'warning');
        return;
    }
    
    try {
        createActorBtn.disabled = true;
        createActorBtn.textContent = 'Creating...';
        
        const response = await fetch('/api/create-actor', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        
        const data = await response.json();
        console.log('Create actor response:', data);
        
        if (data.success) {
            showAlert(`✅ Actor "${name}" created successfully!`, 'success');
            document.getElementById('actorName').value = '';
            await refreshDropdowns();
        } else {
            showAlert(`❌ Error creating actor: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error creating actor:', error);
        showAlert(`❌ Error creating actor: ${error.message}`, 'danger');
    } finally {
        createActorBtn.disabled = false;
        createActorBtn.textContent = 'Create Actor';
    }
});

createDirectorBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const name = document.getElementById('directorName').value;
    
    if (!name) {
        showAlert('⚠️ Please enter director name', 'warning');
        return;
    }
    
    try {
        createDirectorBtn.disabled = true;
        createDirectorBtn.textContent = 'Creating...';
        
        const response = await fetch('/api/create-director', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        
        const data = await response.json();
        console.log('Create director response:', data);
        
        if (data.success) {
            showAlert(`✅ Director "${name}" created successfully!`, 'success');
            document.getElementById('directorName').value = '';
            await refreshDropdowns();
        } else {
            showAlert(`❌ Error creating director: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error creating director:', error);
        showAlert(`❌ Error creating director: ${error.message}`, 'danger');
    } finally {
        createDirectorBtn.disabled = false;
        createDirectorBtn.textContent = 'Create Director';
    }
});

// Create relationships
createActedInBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const actor = document.getElementById('actorSelect').value;
    const movie = document.getElementById('movieSelect').value;
    const role = document.getElementById('roleName').value;
    
    if (!actor || !movie) {
        showAlert('⚠️ Please select both actor and movie', 'warning');
        return;
    }
    
    try {
        createActedInBtn.disabled = true;
        createActedInBtn.textContent = 'Creating...';
        
        const response = await fetch('/api/create-acted-in', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ actor, movie, role })
        });
        
        const data = await response.json();
        console.log('Create acted-in response:', data);
        
        if (data.success) {
            showAlert(`✅ Relationship created: ${actor} ACTED_IN ${movie} as ${role || 'unknown role'}`, 'success');
            document.getElementById('roleName').value = '';
        } else {
            showAlert(`❌ Error creating relationship: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error creating relationship:', error);
        showAlert(`❌ Error creating relationship: ${error.message}`, 'danger');
    } finally {
        createActedInBtn.disabled = false;
        createActedInBtn.textContent = 'Create ACTED_IN Relationship';
    }
});

createDirectedBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const director = document.getElementById('directorSelect').value;
    const movie = document.getElementById('directedMovieSelect').value;
    
    if (!director || !movie) {
        showAlert('⚠️ Please select both director and movie', 'warning');
        return;
    }
    
    try {
        createDirectedBtn.disabled = true;
        createDirectedBtn.textContent = 'Creating...';
        
        const response = await fetch('/api/create-directed', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ director, movie })
        });
        
        const data = await response.json();
        console.log('Create directed response:', data);
        
        if (data.success) {
            showAlert(`✅ Relationship created: ${director} DIRECTED ${movie}`, 'success');
        } else {
            showAlert(`❌ Error creating relationship: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error creating relationship:', error);
        showAlert(`❌ Error creating relationship: ${error.message}`, 'danger');
    } finally {
        createDirectedBtn.disabled = false;
        createDirectedBtn.textContent = 'Create DIRECTED Relationship';
    }
});

// Query execution
queryActorsInInception.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    try {
        queryActorsInInception.disabled = true;
        queryActorsInInception.textContent = 'Querying...';
        
        const query = 'MATCH (a:Actor)-[:ACTED_IN]->(m:Movie {title: "Inception"}) RETURN a.name AS actor';
        await executeQuery(query, 'Actors in Inception');
    } catch (error) {
        console.error('Query error:', error);
        showAlert(`❌ Query error: ${error.message}`, 'danger');
    } finally {
        queryActorsInInception.disabled = false;
        queryActorsInInception.textContent = 'Execute Query';
    }
});

queryNolanMovies.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    try {
        queryNolanMovies.disabled = true;
        queryNolanMovies.textContent = 'Querying...';
        
        const query = 'MATCH (d:Director {name: "Christopher Nolan"})-[:DIRECTED]->(m:Movie) RETURN m.title AS title, m.year AS year';
        await executeQuery(query, 'Movies directed by Christopher Nolan');
    } catch (error) {
        console.error('Query error:', error);
        showAlert(`❌ Query error: ${error.message}`, 'danger');
    } finally {
        queryNolanMovies.disabled = false;
        queryNolanMovies.textContent = 'Execute Query';
    }
});

queryDiCaprioCoStars.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    try {
        queryDiCaprioCoStars.disabled = true;
        queryDiCaprioCoStars.textContent = 'Querying...';
        
        const query = `MATCH (leo:Actor {name: "Leonardo DiCaprio"})-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(coStar:Actor) 
                      WHERE leo <> coStar RETURN DISTINCT coStar.name AS coStar, m.title AS movie 
                      ORDER BY coStar.name`;
        await executeQuery(query, 'Co-stars of Leonardo DiCaprio');
    } catch (error) {
        console.error('Query error:', error);
        showAlert(`❌ Query error: ${error.message}`, 'danger');
    } finally {
        queryDiCaprioCoStars.disabled = false;
        queryDiCaprioCoStars.textContent = 'Execute Query';
    }
});

executeCustomQuery.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    const query = document.getElementById('customQuery').value;
    
    if (!query) {
        showAlert('⚠️ Please enter a Cypher query', 'warning');
        return;
    }
    
    try {
        executeCustomQuery.disabled = true;
        executeCustomQuery.textContent = 'Executing...';
        
        await executeQuery(query, 'Custom Query Results');
    } catch (error) {
        console.error('Query error:', error);
        showAlert(`❌ Query error: ${error.message}`, 'danger');
    } finally {
        executeCustomQuery.disabled = false;
        executeCustomQuery.textContent = 'Execute';
    }
});

// Initialize sample data
initSampleDataBtn.addEventListener('click', async () => {
    if (!isConnected) {
        showAlert('⚠️ Please connect to Neo4j first', 'warning');
        return;
    }
    
    if (!confirm('⚠️ This will clear all existing data and create sample data. Continue?')) {
        return;
    }
    
    try {
        initSampleDataBtn.disabled = true;
        initSampleDataBtn.textContent = 'Initializing...';
        
        const response = await fetch('/api/init-sample-data', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('✅ Sample data initialized successfully!', 'success');
            await refreshDropdowns();
        } else {
            showAlert(`❌ Error initializing sample data: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Error initializing sample data:', error);
        showAlert(`❌ Error initializing sample data: ${error.message}`, 'danger');
    } finally {
        initSampleDataBtn.disabled = false;
        initSampleDataBtn.textContent = 'Initialize Sample Data';
    }
});

// Helper functions
async function refreshDropdowns() {
    if (!isConnected) {
        console.log('Not connected, skipping dropdown refresh');
        return;
    }
    
    try {
        console.log('🔄 Refreshing dropdowns...');
        
        // Get all actors
        const actorsResponse = await fetch('/api/get-actors');
        const actorsData = await actorsResponse.json();
        console.log('Actors data:', actorsData);
        
        const actorSelect = document.getElementById('actorSelect');
        if (actorSelect) {
            actorSelect.innerHTML = '<option value="">Select Actor</option>';
            
            if (actorsData.success && actorsData.data && actorsData.data.records) {
                actorsData.data.records.forEach(record => {
                    const option = document.createElement('option');
                    option.value = record.name;
                    option.textContent = record.name;
                    actorSelect.appendChild(option);
                });
                console.log('✅ Actors dropdown populated with', actorsData.data.records.length, 'items');
            } else {
                console.log('⚠️ No actors data found');
            }
        }
        
        // Get all movies
        const moviesResponse = await fetch('/api/get-movies');
        const moviesData = await moviesResponse.json();
        console.log('Movies data:', moviesData);
        
        const movieSelect = document.getElementById('movieSelect');
        const directedMovieSelect = document.getElementById('directedMovieSelect');
        
        if (movieSelect) {
            movieSelect.innerHTML = '<option value="">Select Movie</option>';
        }
        if (directedMovieSelect) {
            directedMovieSelect.innerHTML = '<option value="">Select Movie</option>';
        }
        
        if (moviesData.success && moviesData.data && moviesData.data.records) {
            moviesData.data.records.forEach(record => {
                const title = record.title;
                
                if (movieSelect) {
                    const option1 = document.createElement('option');
                    option1.value = title;
                    option1.textContent = title;
                    movieSelect.appendChild(option1);
                }
                
                if (directedMovieSelect) {
                    const option2 = document.createElement('option');
                    option2.value = title;
                    option2.textContent = title;
                    directedMovieSelect.appendChild(option2);
                }
            });
            console.log('✅ Movies dropdown populated with', moviesData.data.records.length, 'items');
        } else {
            console.log('⚠️ No movies data found');
        }
        
        // Get all directors
        const directorsResponse = await fetch('/api/get-directors');
        const directorsData = await directorsResponse.json();
        console.log('Directors data:', directorsData);
        
        const directorSelect = document.getElementById('directorSelect');
        if (directorSelect) {
            directorSelect.innerHTML = '<option value="">Select Director</option>';
            
            if (directorsData.success && directorsData.data && directorsData.data.records) {
                directorsData.data.records.forEach(record => {
                    const option = document.createElement('option');
                    option.value = record.name;
                    option.textContent = record.name;
                    directorSelect.appendChild(option);
                });
                console.log('✅ Directors dropdown populated with', directorsData.data.records.length, 'items');
            } else {
                console.log('⚠️ No directors data found');
            }
        }
        
        console.log('✅ All dropdowns refreshed successfully');
        
    } catch (error) {
        console.error('❌ Error refreshing dropdowns:', error);
        showAlert('❌ Error refreshing dropdowns: ' + error.message, 'danger');
    }
}

async function executeQuery(query, title = 'Query Results') {
    try {
        console.log('📝 Executing query:', query);
        const response = await fetch('/api/query', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ query })
        });
        
        const data = await response.json();
        console.log('🔍 [DEBUG] Full API response:', data);
        
        if (data.success) {
            console.log('🔍 [DEBUG] Data to display:', data.data);
            displayResults(data.data, title);
            showAlert(`✅ Query executed successfully! Found ${data.data.records.length} records.`, 'success');
        } else {
            showAlert(`❌ Query failed: ${data.message}`, 'danger');
        }
    } catch (error) {
        console.error('Query execution error:', error);
        showAlert(`❌ Failed to execute query: ${error.message}`, 'danger');
    }
}

function displayResults(result, title) {
    console.log('🔍 [DEBUG] Raw result:', result);
    console.log('🔍 [DEBUG] Result records:', result?.records);
    
    if (!result || !result.records || result.records.length === 0) {
        queryResults.innerHTML = `
            <div class="alert alert-warning">
                <h6>${title}</h6>
                <p class="mb-0">No results found.</p>
            </div>
        `;
        return;
    }
    
    // Debug record pertama
    if (result.records[0]) {
        console.log('🔍 [DEBUG] First record:', result.records[0]);
        console.log('🔍 [DEBUG] First record keys:', result.records[0].keys);
    }
    
    let html = `<h6>${title}</h6>`;
    html += `<p class="text-muted small mb-3">Found ${result.records.length} record(s)</p>`;
    
    // Tampilkan struktur data untuk debugging
    html += `
        <div class="alert alert-info">
            <strong>Debug Info:</strong> 
            Records: ${result.records.length} | 
            Keys in first record: ${result.records[0]?.keys ? result.records[0].keys.join(', ') : 'none'}
        </div>
    `;
    
    // Coba format yang berbeda
    html += '<div class="table-responsive"><table class="table table-striped table-hover table-sm"><thead><tr>';
    
    // Create header row dari keys record pertama
    if (result.records[0] && result.records[0].keys) {
        result.records[0].keys.forEach(key => {
            html += `<th>${escapeHtml(key)}</th>`;
        });
    } else {
        // Jika tidak ada keys, buat dari property object
        const firstRecord = result.records[0];
        Object.keys(firstRecord).forEach(key => {
            if (key !== 'keys') {
                html += `<th>${escapeHtml(key)}</th>`;
            }
        });
    }
    html += '</tr></thead><tbody>';
    
    // Create data rows
    result.records.forEach(record => {
        html += '<tr>';
        
        if (record.keys) {
            // Format dengan keys
            record.keys.forEach(key => {
                let value = record[key];
                console.log(`🔍 [DEBUG] Record key "${key}":`, value);
                
                if (value === null || value === undefined) {
                    value = 'N/A';
                } else if (typeof value === 'object') {
                    value = JSON.stringify(value, null, 2);
                } else {
                    value = value.toString();
                }
                html += `<td>${escapeHtml(value)}</td>`;
            });
        } else {
            // Format tanpa keys - langsung dari property object
            Object.keys(record).forEach(key => {
                if (key !== 'keys') {
                    let value = record[key];
                    console.log(`🔍 [DEBUG] Record property "${key}":`, value);
                    
                    if (value === null || value === undefined) {
                        value = 'N/A';
                    } else if (typeof value === 'object') {
                        value = JSON.stringify(value, null, 2);
                    } else {
                        value = value.toString();
                    }
                    html += `<td>${escapeHtml(value)}</td>`;
                }
            });
        }
        
        html += '</tr>';
    });
    
    html += '</tbody></table></div>';
    
    queryResults.innerHTML = html;
}

function setConnectionStatus(status, text) {
    const statusElement = document.createElement('span');
    statusElement.className = 'connection-status';
    
    switch (status) {
        case 'connected':
            statusElement.classList.add('connected');
            break;
        case 'disconnected':
            statusElement.classList.add('disconnected');
            break;
        case 'connecting':
            statusElement.classList.add('connecting');
            break;
    }
    
    connectionStatus.innerHTML = statusElement.outerHTML + ' ' + text;
}

function showAlert(message, type) {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => {
        if (alert.parentNode) {
            alert.parentNode.removeChild(alert);
        }
    });
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Insert at the top of the container
    const container = document.querySelector('.container');
    if (container && container.firstChild) {
        container.insertBefore(alertDiv, container.firstChild);
    } else if (container) {
        container.appendChild(alertDiv);
    }
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

function escapeHtml(unsafe) {
    if (unsafe === null || unsafe === undefined) {
        return 'N/A';
    }
    return unsafe
        .toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Export for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        isConnected,
        connectToDatabase,
        refreshDropdowns,
        executeQuery,
        displayResults
    };
}