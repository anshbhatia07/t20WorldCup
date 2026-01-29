const { useState, useEffect } = React;

// Placeholder for players - will be loaded from API
let PLAYERS = [];

// Function to fetch players from the backend API
async function loadPlayers() {
    try {
        const response = await fetch('/api/players');
        const data = await response.json();
        PLAYERS = data;
        console.log(`✓ Loaded ${PLAYERS.length} players from the backend`);
    } catch (error) {
        console.error('Error loading players:', error);
        PLAYERS = [];
    }
}

// Function to refresh player points from Excel
async function refreshPointsFromExcel(setUserTeam, userTeam) {
    console.log('🔄 Starting Excel import...');
    try {
        const response = await fetch('/api/points/import-from-excel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        console.log('Response status:', response.status);
        const result = await response.json();
        console.log('Response result:', result);
        
        if (result.status === 'success') {
            // Reload players to get updated points
            console.log('✓ Reloading players...');
            await loadPlayers();
            
            // Update userTeam with new points from PLAYERS
            if (setUserTeam && userTeam) {
                const updatedTeam = userTeam.map(teamPlayer => {
                    const updatedPlayer = PLAYERS.find(p => p.id === teamPlayer.id);
                    return updatedPlayer ? { ...teamPlayer, points: updatedPlayer.points || 0 } : teamPlayer;
                });
                setUserTeam(updatedTeam);
                console.log('✓ Team points updated');
            }
            
            return { success: true, message: result.message };
        } else {
            return { success: false, message: result.message || 'Unknown error' };
        }
    } catch (error) {
        console.error('❌ Excel import error:', error);
        return { success: false, message: `Error: ${error.message}` };
    }
}

// Login/Register Component
function AuthPage({ onAuthenticate }) {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (isLogin) {
            if (!email || !password) {
                setError('Please fill in all fields');
                return;
            }
        } else {
            if (!email || !password || !displayName) {
                setError('Please fill in all fields');
                return;
            }
            if (displayName.length < 2) {
                setError('Display name must be at least 2 characters');
                return;
            }
        }

        // Store user data in localStorage
        const userData = {
            email,
            displayName: isLogin ? email.split('@')[0] : displayName,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('user', JSON.stringify(userData));
        onAuthenticate(userData);
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>⚡ T20 Fantasy</h1>
                    <p>Cricket Fantasy League 2026</p>
                </div>

                <div className="auth-tabs">
                    <button
                        className={`auth-tab ${isLogin ? 'active' : ''}`}
                        onClick={() => {
                            setIsLogin(true);
                            setError('');
                            setDisplayName('');
                        }}
                    >
                        Sign In
                    </button>
                    <button
                        className={`auth-tab ${!isLogin ? 'active' : ''}`}
                        onClick={() => {
                            setIsLogin(false);
                            setError('');
                        }}
                    >
                        Sign Up
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="your@email.com"
                        />
                    </div>

                    {!isLogin && (
                        <div className="form-group">
                            <label>Display Name</label>
                            <input
                                type="text"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder="e.g., Virat King"
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    <button type="submit" className="auth-submit">
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </button>
                </form>

                <div className="auth-demo">
                    <p style={{ fontSize: '0.85rem', color: '#a0aec0' }}>
                        💡 Demo: Use any email/password to get started
                    </p>
                </div>
            </div>
        </div>
    );
}

// Scoring System - Points per player based on position
function getPlayerScore(player) {
    const baseScores = {
        'Batsman': 5,
        'Bowler': 3,
        'All-rounder': 4,
        'Wicket Keeper': 4
    };
    return baseScores[player.position] || 0;
}

// Calculate total team points (only playing XI, including transfer penalties)
function calculateTeamPoints(team, transferPenalty = 0) {
    // Only count players marked as playing (playing XI)
    const playingXI = team.filter(p => p.isPlaying);
    const basePoints = playingXI.reduce((total, player) => total + (player.points || 0), 0);
    return basePoints - transferPenalty;
}

// Dashboard Component
function Dashboard({ userTeam, setUserTeam, userBudget, userPoints, transfers, transferPenalty, inLeague, displayName }) {
    const [pointsMessage, setPointsMessage] = useState('');
    const isSquadComplete = userTeam.length === 15;
    const squadStatus = isSquadComplete ? 'Complete' : 'Incomplete';
    const leagueRank = inLeague ? '#1' : 'N/A';
    const leagueInfo = inLeague ? 'Out of 2,543' : 'Join/Create League';
    
    const handleRefreshPoints = async () => {
        setPointsMessage('Refreshing...');
        const result = await refreshPointsFromExcel(setUserTeam, userTeam);
        setPointsMessage(result.message);
        setTimeout(() => setPointsMessage(''), 4000);
    };
    
    return (
        <div className="dashboard">
            <div className="welcome-section">
                <h2>Welcome, <span className="display-name">{displayName}</span>! 🏏</h2>
                <p>Ready to build your championship team?</p>
                {pointsMessage && <div style={{ fontSize: '0.9rem', color: pointsMessage.includes('Error') ? '#fc8181' : '#48bb78', marginTop: '0.5rem' }}>
                    {pointsMessage}
                </div>}
                <button 
                    className="secondary-btn"
                    onClick={handleRefreshPoints}
                    style={{ marginTop: '0.5rem', fontSize: '0.9rem', padding: '0.6rem 1rem', fontWeight: '500' }}
                    title="Import player points from player_points.xlsx file"
                >
                    🔄 Refresh Points
                </button>
            </div>
            
            <div className="stat-card">
                <div className="stat-label">Total Points</div>
                <div className="stat-value">{userPoints}</div>
                <div className="stat-sub">This Gameweek {transferPenalty > 0 && `(-${transferPenalty} pts penalty)`}</div>
            </div>
            <div className="stat-card">
                <div className="stat-label">Budget Remaining</div>
                <div className="stat-value">${(userBudget).toFixed(1)}M</div>
                <div className="stat-sub">Out of $100M</div>
            </div>
            <div className="stat-card">
                <div className="stat-label">Squad Status</div>
                <div className="stat-value" style={{ color: isSquadComplete ? '#48bb78' : '#f6ad55' }}>
                    {userTeam.length}/15
                </div>
                <div className="stat-sub">{squadStatus}</div>
            </div>
            <div className="stat-card">
                <div className="stat-label">League Rank</div>
                <div className="stat-value">{leagueRank}</div>
                <div className="stat-sub">{leagueInfo}</div>
            </div>
            <div className="stat-card">
                <div className="stat-label">Transfers Left</div>
                <div className="stat-value">{transfers}</div>
                <div className="stat-sub">Free transfers (Max 5)</div>
            </div>
            <div className="stat-card">
                <div className="stat-label">XI Status</div>
                <div className="stat-value" style={{ color: isSquadComplete ? '#48bb78' : '#fc8181' }}>
                    {isSquadComplete ? 'Ready' : 'Pending'}
                </div>
                <div className="stat-sub">{isSquadComplete ? 'Ready to Play' : 'Select all 15 players'}</div>
            </div>
        </div>
    );
}

// Team Picker Component
function TeamPicker({ userTeam, setUserTeam, userBudget, setUserBudget }) {
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [selectedPosition, setSelectedPosition] = useState(null);
    const [message, setMessage] = useState('');

    // Dynamically extract unique countries from PLAYERS
    const countries = [...new Set(PLAYERS.map(p => p.country))].sort();
    const positions = ['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'];
    const MAX_BY_POSITION = {
        'Batsman': 5,
        'Bowler': 5,
        'All-rounder': 3,
        'Wicket Keeper': 2
    };

    const filteredPlayers = PLAYERS.filter(player => {
        const countryMatch = !selectedCountry || player.country === selectedCountry;
        const positionMatch = !selectedPosition || player.position === selectedPosition;
        const notSelected = !userTeam.find(p => p.id === player.id);
        return countryMatch && positionMatch && notSelected;
    });

    const countryCount = (country) => userTeam.filter(p => p.country === country).length;
    const positionCount = (position) => userTeam.filter(p => p.position === position).length;

    const canSelectPlayer = (player) => {
        if (userTeam.length >= 15) return false;
        if (countryCount(player.country) >= 3) return false;
        const maxAllowed = MAX_BY_POSITION[player.position] || 0;
        if (positionCount(player.position) >= maxAllowed) return false;
        if (userBudget < player.price) return false;
        return true;
    };

    const selectPlayer = (player) => {
        if (canSelectPlayer(player)) {
            setUserTeam([...userTeam, player]);
            setUserBudget(userBudget - player.price);
            setMessage(`${player.name} added to team!`);
            setTimeout(() => setMessage(''), 2000);
        } else {
            setMessage('Cannot add this player');
            setTimeout(() => setMessage(''), 2000);
        }
    };

    const removePlayer = (playerId) => {
        const player = userTeam.find(p => p.id === playerId);
        if (player) {
            setUserTeam(userTeam.filter(p => p.id !== playerId));
            setUserBudget(userBudget + player.price);
        }
    };

    return (
        <div className="team-picker">
            <div className="players-pool">
                <div className="section-title">Available Players</div>
                {message && <div className="success">{message}</div>}

                <div className="filter-bar">
                    <button
                        className={`filter-btn ${!selectedCountry ? 'active' : ''}`}
                        onClick={() => setSelectedCountry(null)}
                    >
                        All Countries
                    </button>
                    {countries.map(country => (
                        <button
                            key={country}
                            className={`filter-btn ${selectedCountry === country ? 'active' : ''}`}
                            onClick={() => setSelectedCountry(country)}
                        >
                            {country}
                        </button>
                    ))}
                </div>

                <div className="filter-bar">
                    <button
                        className={`filter-btn ${!selectedPosition ? 'active' : ''}`}
                        onClick={() => setSelectedPosition(null)}
                    >
                        All Positions
                    </button>
                    {positions.map(position => (
                        <button
                            key={position}
                            className={`filter-btn ${selectedPosition === position ? 'active' : ''}`}
                            onClick={() => setSelectedPosition(position)}
                        >
                            {position}
                        </button>
                    ))}
                </div>

                <div className="players-list">
                    {filteredPlayers.map(player => (
                        <div key={player.id} className="player-card">
                            <div className="player-info">
                                <div className="player-name">{player.name}</div>
                                <div className="player-meta">{player.position} • {player.country}</div>
                                {player.points > 0 && <div className="player-points" style={{ color: '#48bb78', fontSize: '0.9rem', marginTop: '0.25rem' }}>📊 {player.points} pts</div>}
                            </div>
                            <div className="player-price">${(player.price).toFixed(1)}M</div>
                            <button
                                className="select-btn"
                                onClick={() => selectPlayer(player)}
                                disabled={!canSelectPlayer(player)}
                            >
                                {userTeam.find(p => p.id === player.id) ? 'Selected' : 'Select'}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="team-summary">
                <div className="section-title">Your Squad</div>

                <div className="budget-info">
                    <div className="budget-row">
                        <span>Budget Used:</span>
                        <span>${((100 - userBudget).toFixed(1))}M</span>
                    </div>
                    <div className="budget-row">
                        <span>Budget Remaining:</span>
                        <span>${(userBudget).toFixed(1)}M</span>
                    </div>
                    <div className="budget-row">
                        <span>Total Budget:</span>
                        <span>$100M</span>
                    </div>
                </div>

                {['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'].map(position => (
                    <div key={position} className="squad-section">
                        <div className="squad-section-title">
                            {position} ({positionCount(position)}/{MAX_BY_POSITION[position]})
                        </div>
                        {userTeam
                            .filter(p => p.position === position)
                            .map(player => (
                                <div key={player.id} className="squad-item">
                                    <div className="squad-item-name">{player.name}</div>
                                    <div className="squad-item-price">${(player.price).toFixed(1)}M</div>
                                    <button
                                        className="remove-btn"
                                        onClick={() => removePlayer(player.id)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                    </div>
                ))}

                <div className="action-buttons">
                    <button
                        className="primary-btn"
                        disabled={!(userTeam.length === 15 && positionCount('Batsman') === MAX_BY_POSITION['Batsman'] && positionCount('Bowler') === MAX_BY_POSITION['Bowler'] && positionCount('All-rounder') === MAX_BY_POSITION['All-rounder'] && positionCount('Wicket Keeper') === MAX_BY_POSITION['Wicket Keeper'])}
                        onClick={async () => {
                            try {
                                const payload = { team: userTeam, budget: userBudget };
                                const resp = await fetch('/api/team', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(payload)
                                });
                                const result = await resp.json();
                                setMessage(result.message || 'Squad saved');
                                setTimeout(() => setMessage(''), 2500);
                            } catch (err) {
                                console.error('Save failed', err);
                                setMessage('Failed to save squad');
                                setTimeout(() => setMessage(''), 2500);
                            }
                        }}
                    >
                        Save Squad
                    </button>
                    <button
                        className="secondary-btn"
                        onClick={() => {
                            setUserTeam([]);
                            setUserBudget(100);
                        }}
                    >
                        Clear All
                    </button>
                </div>
            </div>
        </div>
    );
}

// Current Team Component
function CurrentTeam({ userTeam, setUserTeam }) {
    const [benchRanking, setBenchRanking] = useState([]);
    const [validationMessage, setValidationMessage] = useState('');
    const [showValidationModal, setShowValidationModal] = useState(false);

    // Count by position
    const batsmenCount = userTeam.filter(p => p.position === 'Batsman').length;
    const bowlersCount = userTeam.filter(p => p.position === 'Bowler').length;
    const allroundersCount = userTeam.filter(p => p.position === 'All-rounder').length;
    const keeperCount = userTeam.filter(p => p.position === 'Wicket Keeper').length;

    // New XI composition: 4 batsmen, 4 bowlers, 2 all-rounders, 1 wicket keeper (11 total)
    const defaultXI = () => {
        const playingIds = userTeam.filter(p => p.isPlaying).map(p => p.id);
        if (playingIds.length > 0) {
            return playingIds;
        }
        
        const bats = userTeam.filter(p => p.position === 'Batsman').slice(0, 4).map(p => p.id);
        const bowls = userTeam.filter(p => p.position === 'Bowler').slice(0, 4).map(p => p.id);
        const alls = userTeam.filter(p => p.position === 'All-rounder').slice(0, 2).map(p => p.id);
        const keeps = userTeam.filter(p => p.position === 'Wicket Keeper').slice(0, 1).map(p => p.id);
        return [...bats, ...bowls, ...alls, ...keeps];
    };

    const [playingOrder, setPlayingOrder] = useState(defaultXI);

    useEffect(() => {
        const ids = userTeam.map(p => p.id);
        const filtered = playingOrder.filter(id => ids.includes(id));
        const missing = 11 - filtered.length;
        const pool = userTeam.map(p => p.id).filter(id => !filtered.includes(id));
        const refill = pool.slice(0, Math.max(0, missing));
        setPlayingOrder([...filtered, ...refill].slice(0, 11));
        
        // Initialize bench ranking
        const benchPlayers = userTeam.filter(p => !filtered.includes(p.id) && !refill.includes(p.id));
        setBenchRanking(benchPlayers.map(p => p.id));
    }, [userTeam]);

    const playingXI = playingOrder.map(id => userTeam.find(p => p.id === id)).filter(Boolean);
    const bench = userTeam.filter(p => !playingOrder.includes(p.id));

    // XI composition validation
    const xiComposition = {
        batsmen: playingXI.filter(p => p.position === 'Batsman').length,
        bowlers: playingXI.filter(p => p.position === 'Bowler').length,
        allrounders: playingXI.filter(p => p.position === 'All-rounder').length,
        keepers: playingXI.filter(p => p.position === 'Wicket Keeper').length,
    };

    const isValidXI = xiComposition.batsmen === 4 && xiComposition.bowlers === 4 && 
                      xiComposition.allrounders === 2 && xiComposition.keepers === 1;

    const handleSaveTeam = async () => {
        if (!isValidXI) {
            setValidationMessage(`Invalid XI composition! Required: 4 Batsmen, 4 Bowlers, 2 All-rounders, 1 Wicket Keeper\nCurrent: ${xiComposition.batsmen}B, ${xiComposition.bowlers}Bo, ${xiComposition.allrounders}A, ${xiComposition.keepers}WK`);
            setShowValidationModal(true);
            return;
        }

        try {
            const newTeam = userTeam.map(p => ({ ...p, isPlaying: playingOrder.includes(p.id) }));
            await fetch('/api/team', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ team: newTeam })
            });
            setValidationMessage('Team saved successfully!');
            setShowValidationModal(true);
            setTimeout(() => setShowValidationModal(false), 2000);
        } catch (err) {
            console.error('Failed to save team', err);
        }
    };

    const togglePlaying = (playerId) => {
        if (isPlaying(playerId)) {
            setPlayingOrder(playingOrder.filter(id => id !== playerId));
        } else {
            if (playingOrder.length < 11) {
                setPlayingOrder([...playingOrder, playerId]);
            }
        }
    };

    const isPlaying = (playerId) => playingOrder.includes(playerId);

    // Organize playing XI by position
    const xiByPosition = {
        batsmen: playingXI.filter(p => p.position === 'Batsman'),
        keepers: playingXI.filter(p => p.position === 'Wicket Keeper'),
        allrounders: playingXI.filter(p => p.position === 'All-rounder'),
        bowlers: playingXI.filter(p => p.position === 'Bowler'),
    };

    // Rank bench players
    const rankedBench = benchRanking.map(id => userTeam.find(p => p.id === id)).filter(Boolean);

    const moveBenchUp = (idx) => {
        if (idx > 0) {
            const newRanking = [...benchRanking];
            [newRanking[idx], newRanking[idx - 1]] = [newRanking[idx - 1], newRanking[idx]];
            setBenchRanking(newRanking);
        }
    };

    const moveBenchDown = (idx) => {
        if (idx < benchRanking.length - 1) {
            const newRanking = [...benchRanking];
            [newRanking[idx], newRanking[idx + 1]] = [newRanking[idx + 1], newRanking[idx]];
            setBenchRanking(newRanking);
        }
    };

    return (
        <div className="current-team">
            {/* Validation Modal */}
            {showValidationModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        backgroundColor: validationMessage.includes('saved') ? '#1a472a' : '#472a2a',
                        borderRadius: '8px',
                        padding: '2rem',
                        maxWidth: '500px',
                        width: '90%',
                        border: validationMessage.includes('saved') ? '2px solid #48bb78' : '2px solid #f56565'
                    }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem', color: validationMessage.includes('saved') ? '#48bb78' : '#f56565' }}>
                            {validationMessage.includes('saved') ? '✓ Success' : '⚠ Invalid Team'}
                        </div>
                        <div style={{ fontSize: '0.95rem', color: '#e2e8f0', whiteSpace: 'pre-wrap', marginBottom: '1.5rem' }}>
                            {validationMessage}
                        </div>
                        <button
                            onClick={() => setShowValidationModal(false)}
                            style={{
                                padding: '0.75rem 1.5rem',
                                backgroundColor: '#48bb78',
                                color: '#1a202c',
                                border: 'none',
                                borderRadius: '4px',
                                fontWeight: 'bold',
                                cursor: 'pointer'
                            }}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            <div className="team-grid">
                <div className="xi-section">
                    <div className="xi-section-title" style={{ marginBottom: '1.5rem' }}>
                        Playing XI (11 Players)
                    </div>

                    {/* Batsmen Section */}
                    {xiByPosition.batsmen.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '600', color: '#48bb78', marginBottom: '1rem' }}>
                                Batsmen ({xiByPosition.batsmen.length}/4)
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                {xiByPosition.batsmen.map(player => (
                                    <div key={player.id} style={{
                                        backgroundColor: '#2d3748',
                                        padding: '1rem',
                                        borderRadius: '6px',
                                        border: '2px solid #48bb78'
                                    }}>
                                        <div style={{ fontWeight: 'bold', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.country}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#48bb78', marginTop: '0.5rem' }}>📊 {player.points || 0} pts</div>
                                        <button className="secondary-btn" style={{ marginTop: '0.5rem', width: '100%' }} onClick={() => togglePlaying(player.id)}>Send to Bench</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Wicket Keeper Section */}
                    {xiByPosition.keepers.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '600', color: '#48bb78', marginBottom: '1rem' }}>
                                Wicket Keeper ({xiByPosition.keepers.length}/1)
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                {xiByPosition.keepers.map(player => (
                                    <div key={player.id} style={{
                                        backgroundColor: '#2d3748',
                                        padding: '1rem',
                                        borderRadius: '6px',
                                        border: '2px solid #48bb78'
                                    }}>
                                        <div style={{ fontWeight: 'bold', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.country}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#48bb78', marginTop: '0.5rem' }}>📊 {player.points || 0} pts</div>
                                        <button className="secondary-btn" style={{ marginTop: '0.5rem', width: '100%' }} onClick={() => togglePlaying(player.id)}>Send to Bench</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* All-rounder Section */}
                    {xiByPosition.allrounders.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '600', color: '#48bb78', marginBottom: '1rem' }}>
                                All-rounder ({xiByPosition.allrounders.length}/2)
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                {xiByPosition.allrounders.map(player => (
                                    <div key={player.id} style={{
                                        backgroundColor: '#2d3748',
                                        padding: '1rem',
                                        borderRadius: '6px',
                                        border: '2px solid #48bb78'
                                    }}>
                                        <div style={{ fontWeight: 'bold', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.country}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#48bb78', marginTop: '0.5rem' }}>📊 {player.points || 0} pts</div>
                                        <button className="secondary-btn" style={{ marginTop: '0.5rem', width: '100%' }} onClick={() => togglePlaying(player.id)}>Send to Bench</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Bowlers Section */}
                    {xiByPosition.bowlers.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '600', color: '#48bb78', marginBottom: '1rem' }}>
                                Bowlers ({xiByPosition.bowlers.length}/4)
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                {xiByPosition.bowlers.map(player => (
                                    <div key={player.id} style={{
                                        backgroundColor: '#2d3748',
                                        padding: '1rem',
                                        borderRadius: '6px',
                                        border: '2px solid #48bb78'
                                    }}>
                                        <div style={{ fontWeight: 'bold', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.country}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#48bb78', marginTop: '0.5rem' }}>📊 {player.points || 0} pts</div>
                                        <button className="secondary-btn" style={{ marginTop: '0.5rem', width: '100%' }} onClick={() => togglePlaying(player.id)}>Send to Bench</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Validation Status */}
                    <div style={{
                        backgroundColor: isValidXI ? '#1a472a' : '#472a2a',
                        padding: '1rem',
                        borderRadius: '6px',
                        marginTop: '1.5rem',
                        border: isValidXI ? '1px solid #48bb78' : '1px solid #f56565'
                    }}>
                        <div style={{ color: isValidXI ? '#48bb78' : '#f56565', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                            {isValidXI ? '✓ Valid XI' : '✗ Invalid XI'}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#cbd5e0' }}>
                            {xiComposition.batsmen}B • {xiComposition.bowlers}Bo • {xiComposition.allrounders}A • {xiComposition.keepers}WK
                        </div>
                    </div>
                </div>

                <div className="bench-section" style={{ borderRadius: '6px', padding: '1.5rem', backgroundColor: '#1a202c' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#e2e8f0' }}>
                        Bench ({rankedBench.length} Players) — Rank for substitution order
                    </div>
                    {rankedBench.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {rankedBench.map((player, idx) => (
                                <div key={player.id} style={{
                                    backgroundColor: '#2d3748',
                                    padding: '1rem',
                                    borderRadius: '6px',
                                    border: '1px solid #4a5568',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div>
                                        <div style={{ fontWeight: 'bold', color: '#e2e8f0', fontSize: '1rem' }}>
                                            #{idx + 1} {player.name}
                                        </div>
                                        <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>
                                            {player.position} • {player.country}
                                        </div>
                                        <div style={{ fontSize: '0.85rem', color: '#cbd5e0', marginTop: '0.25rem' }}>
                                            📊 {player.points || 0} pts
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            disabled={idx === 0}
                                            onClick={() => moveBenchUp(idx)}
                                            style={{
                                                padding: '0.5rem 0.75rem',
                                                backgroundColor: idx === 0 ? '#4a5568' : '#48bb78',
                                                color: '#1a202c',
                                                border: 'none',
                                                borderRadius: '4px',
                                                cursor: idx === 0 ? 'not-allowed' : 'pointer',
                                                fontWeight: 'bold',
                                                opacity: idx === 0 ? 0.5 : 1
                                            }}
                                        >
                                            ↑
                                        </button>
                                        <button
                                            disabled={idx === rankedBench.length - 1}
                                            onClick={() => moveBenchDown(idx)}
                                            style={{
                                                padding: '0.5rem 0.75rem',
                                                backgroundColor: idx === rankedBench.length - 1 ? '#4a5568' : '#48bb78',
                                                color: '#1a202c',
                                                border: 'none',
                                                borderRadius: '4px',
                                                cursor: idx === rankedBench.length - 1 ? 'not-allowed' : 'pointer',
                                                fontWeight: 'bold',
                                                opacity: idx === rankedBench.length - 1 ? 0.5 : 1
                                            }}
                                        >
                                            ↓
                                        </button>
                                        <button
                                            onClick={() => togglePlaying(player.id)}
                                            style={{
                                                padding: '0.5rem 1rem',
                                                backgroundColor: '#38ef7d',
                                                color: '#1a202c',
                                                border: 'none',
                                                borderRadius: '4px',
                                                cursor: 'pointer',
                                                fontWeight: 'bold'
                                            }}
                                        >
                                            Bring to XI
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ color: '#a0aec0', textAlign: 'center', padding: '2rem' }}>
                            No bench players
                        </div>
                    )}
                </div>
            </div>

            <div className="team-stats">
                <div className="section-title">Team Statistics</div>

                <div className="stats-row">
                    <span className="stats-label">Total Players:</span>
                    <span className="stats-value">{userTeam.length}/15</span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">XI Status:</span>
                    <span className="stats-value" style={{ color: isValidXI ? '#48bb78' : '#f56565' }}>
                        {isValidXI ? '✓ Valid' : '✗ Invalid'}
                    </span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">Batsmen (XI/Squad):</span>
                    <span className="stats-value">{xiComposition.batsmen}/4 ({batsmenCount}/5)</span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">Bowlers (XI/Squad):</span>
                    <span className="stats-value">{xiComposition.bowlers}/4 ({bowlersCount}/5)</span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">All-rounders (XI/Squad):</span>
                    <span className="stats-value">{xiComposition.allrounders}/2 ({allroundersCount}/3)</span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">Wicket Keepers (XI/Squad):</span>
                    <span className="stats-value">{xiComposition.keepers}/1 ({keeperCount}/2)</span>
                </div>

                <div className="stats-row">
                    <span className="stats-label">Points (This Gameweek):</span>
                    <span className="stats-value points-highlight">{playingXI.reduce((total, p) => total + (p.points || 0), 0)} pts</span>
                </div>

                <div className="action-buttons" style={{ marginTop: '1.5rem' }}>
                    <button
                        onClick={handleSaveTeam}
                        disabled={!isValidXI}
                        style={{
                            padding: '0.75rem 1.5rem',
                            backgroundColor: isValidXI ? '#48bb78' : '#4a5568',
                            color: '#1a202c',
                            border: 'none',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            cursor: isValidXI ? 'pointer' : 'not-allowed',
                            opacity: isValidXI ? 1 : 0.5
                        }}
                    >
                        Save Team
                    </button>
                </div>
            </div>
        </div>
    );
}

// Transfers Component
function Transfers({ userTeam, setUserTeam, userBudget, setUserBudget, transferPenalty, setTransferPenalty, availableTransfers }) {
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [selectedPosition, setSelectedPosition] = useState(null);
    const [playerToRemove, setPlayerToRemove] = useState(null);
    const [playerToAdd, setPlayerToAdd] = useState(null);
    const [hasWildcard] = useState(true);
    const [message, setMessage] = useState('');
    const [transferHistory, setTransferHistory] = useState([]);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    // Load transfer history from backend on component mount
    useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/team');
                const data = await res.json();
                if (data.transfer_history) {
                    setTransferHistory(data.transfer_history);
                }
            } catch (err) {
                console.error('Failed to load transfer history', err);
            }
        })();
    }, []);

    // Get current team from userTeam state
    const currentTeam = userTeam;
    const playingXI = currentTeam.filter(p => p.isPlaying).slice(0, 11);
    const bench = currentTeam.filter(p => !p.isPlaying);

    // Dynamically extract unique countries from PLAYERS
    const countries = [...new Set(PLAYERS.map(p => p.country))].sort();
    const positions = ['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'];

    // Available players are those not in current team
    const availablePlayers = PLAYERS.filter(player => {
        const countryMatch = !selectedCountry || player.country === selectedCountry;
        const positionMatch = !selectedPosition || player.position === selectedPosition;
        const notSelected = !currentTeam.find(p => p.id === player.id);
        return countryMatch && positionMatch && notSelected;
    });

    const handleMakeTransfer = (playerIn) => {
        if (!playerToRemove) {
            setMessage('Please select a player to remove first');
            setTimeout(() => setMessage(''), 2000);
            return;
        }
        
        setPlayerToAdd(playerIn);
        setShowConfirmModal(true);
    };

    const confirmTransfer = () => {
        if (!playerToRemove || !playerToAdd) return;

        // Calculate transfer cost: add removed player's price back, subtract new player's price
        const budgetFromRemoval = userBudget + playerToRemove.price;
        const newBudget = budgetFromRemoval - playerToAdd.price;
        const netCost = playerToAdd.price - playerToRemove.price;

        // Check if user has enough budget
        if (newBudget < 0) {
            setMessage('Not enough budget for this transfer');
            setTimeout(() => setMessage(''), 2000);
            setShowConfirmModal(false);
            return;
        }

        // Update team
        const updatedTeam = currentTeam.map(p => 
            p.id === playerToRemove.id ? playerToAdd : p
        );
        
        // Add to transfer history
        const transfer = {
            out: playerToRemove.name,
            in: playerToAdd.name,
            cost: netCost
        };
        const newTransferHistory = [...transferHistory, transfer];
        setTransferHistory(newTransferHistory);

        // Check if transfer exceeds available transfers and apply penalty
        let newPenalty = transferPenalty;
        let penaltyApplied = false;
        if (newTransferHistory.length > availableTransfers) {
            newPenalty = (newTransferHistory.length - availableTransfers) * 4;
            if (newPenalty > transferPenalty) {
                penaltyApplied = true;
            }
            setTransferPenalty(newPenalty);
        }

        // Update state
        setUserTeam(updatedTeam);
        setUserBudget(newBudget);
        setPlayerToRemove(null);
        setPlayerToAdd(null);
        setShowConfirmModal(false);
        
        // Save updated team, history, and penalty to backend
        (async () => {
            try {
                await fetch('/api/team', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        team: updatedTeam, 
                        budget: newBudget,
                        transfer_history: newTransferHistory,
                        transfer_penalty: newPenalty
                    })
                });
            } catch (err) {
                console.error('Failed to save team after transfer', err);
            }
        })();
        
        // Show message with penalty info if applicable
        if (penaltyApplied) {
            setMessage(`✓ Transferred ${playerToRemove.name} → ${playerToAdd.name} (-4 pts for extra transfer)`);
        } else {
            setMessage(`✓ Transferred ${playerToRemove.name} → ${playerToAdd.name}`);
        }
        setTimeout(() => setMessage(''), 2500);
    };

    return (
        <div className="transfers-main">
            {/* Status Bar */}
            <div style={{
                backgroundColor: '#2d3748',
                padding: '1.5rem',
                marginBottom: '2rem',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                border: '1px solid #4a5568'
            }}>
                <div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#38ef7d' }}>
                        Transfers Left: {availableTransfers}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>
                        Free transfers available this gameweek
                    </div>
                </div>
                <div style={{ textAlign: 'center', flex: 1 }}>
                    {playerToRemove && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
                            <div style={{ fontSize: '0.95rem', color: '#f56565' }}>
                                Selected: <strong>{playerToRemove.name}</strong> to remove
                            </div>
                            <button
                                onClick={() => setPlayerToRemove(null)}
                                style={{
                                    padding: '0.5rem 1rem',
                                    backgroundColor: '#48bb78',
                                    color: '#1a202c',
                                    border: 'none',
                                    borderRadius: '4px',
                                    fontWeight: 'bold',
                                    fontSize: '0.85rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    whiteSpace: 'nowrap'
                                }}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#38a169'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = '#48bb78'}
                            >
                                Restore Player
                            </button>
                        </div>
                    )}
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1rem', color: hasWildcard ? '#38ef7d' : '#cbd5e0' }}>
                        🎯 Wildcard: {hasWildcard ? 'Available' : 'Used'}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.25rem' }}>
                        Extra transfers cost -4 pts each
                    </div>
                </div>
            </div>

            {/* Budget Display */}
            <div style={{
                backgroundColor: '#1a202c',
                padding: '1rem 1.5rem',
                marginBottom: '2rem',
                borderRadius: '6px',
                border: '1px solid #4a5568',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                <div>
                    <div style={{ fontSize: '0.9rem', color: '#a0aec0' }}>Money in Bank</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#38ef7d', marginTop: '0.25rem' }}>
                        ${userBudget.toFixed(1)}M
                    </div>
                </div>
                <div>
                    <div style={{ fontSize: '0.9rem', color: '#a0aec0' }}>Total Transfers This Week</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#cbd5e0', marginTop: '0.25rem' }}>
                        {transferHistory.length}/{availableTransfers}
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirmModal && playerToRemove && playerToAdd && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        backgroundColor: '#2d3748',
                        borderRadius: '8px',
                        padding: '2rem',
                        maxWidth: '500px',
                        width: '90%',
                        border: '2px solid #4a5568'
                    }}>
                        <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#e2e8f0', marginBottom: '1.5rem' }}>
                            Confirm Transfer
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <div style={{ fontSize: '0.95rem', color: '#a0aec0', marginBottom: '0.5rem' }}>Player Out:</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#f56565' }}>
                                🔴 {playerToRemove.name}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#cbd5e0' }}>
                                {playerToRemove.position} • {playerToRemove.country}
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                            <div style={{ fontSize: '1.5rem', color: '#48bb78' }}>⬇️ ⬆️</div>
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <div style={{ fontSize: '0.95rem', color: '#a0aec0', marginBottom: '0.5rem' }}>Player In:</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#48bb78' }}>
                                🟢 {playerToAdd.name}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#cbd5e0' }}>
                                {playerToAdd.position} • {playerToAdd.country}
                            </div>
                        </div>

                        {playerToAdd.price - playerToRemove.price > 0 && (
                            <div style={{
                                backgroundColor: '#1a202c',
                                padding: '1rem',
                                borderRadius: '6px',
                                marginBottom: '1.5rem',
                                border: '1px solid #4a5568'
                            }}>
                                <div style={{ fontSize: '0.9rem', color: '#a0aec0', marginBottom: '0.5rem' }}>Budget Breakdown:</div>
                                <div style={{ fontSize: '0.85rem', color: '#cbd5e0', marginBottom: '0.5rem' }}>
                                    Current: ${userBudget.toFixed(1)}M + ${playerToRemove.price.toFixed(1)}M (from removal)
                                </div>
                                <div style={{ fontSize: '0.85rem', color: '#cbd5e0', marginBottom: '0.5rem' }}>
                                    New Player Cost: -${playerToAdd.price.toFixed(1)}M
                                </div>
                                <div style={{ fontSize: '1rem', fontWeight: 'bold', color: '#f6ad55', marginTop: '0.5rem' }}>
                                    Net Cost: ${(playerToAdd.price - playerToRemove.price).toFixed(1)}M
                                </div>
                            </div>
                        )}

                        <div style={{
                            backgroundColor: '#1a202c',
                            padding: '1rem',
                            borderRadius: '6px',
                            marginBottom: '1.5rem',
                            border: '1px solid #4a5568'
                        }}>
                            <div style={{ fontSize: '0.9rem', color: '#a0aec0', marginBottom: '0.5rem' }}>New Budget:</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#38ef7d' }}>
                                ${(userBudget + playerToRemove.price - playerToAdd.price).toFixed(1)}M
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => {
                                    setShowConfirmModal(false);
                                    setPlayerToAdd(null);
                                }}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: '#4a5568',
                                    color: '#e2e8f0',
                                    border: 'none',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#5a6578'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = '#4a5568'}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmTransfer}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: '#48bb78',
                                    color: '#1a202c',
                                    border: 'none',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    fontWeight: 'bold',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#38a169'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = '#48bb78'}
                            >
                                Confirm Transfer
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Transfer Interface */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                {/* Left: Current Team */}
                <div className="current-squad-transfer">
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#e2e8f0' }}>
                        Your Squad ({currentTeam.length} Players)
                    </div>

                    {/* Playing XI */}
                    <div style={{ marginBottom: '2rem' }}>
                        <div style={{ fontSize: '0.95rem', fontWeight: '600', color: '#48bb78', marginBottom: '1rem' }}>
                            Playing XI (11 Players)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
                            {playingXI.map(player => (
                                <div key={player.id} style={{
                                    backgroundColor: '#2d3748',
                                    padding: '1rem',
                                    borderRadius: '6px',
                                    border: '2px solid #48bb78',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    textAlign: 'center',
                                    opacity: playerToRemove?.id === player.id ? 0.6 : 1,
                                }} onClick={() => setPlayerToRemove(player)}>
                                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#e2e8f0' }}>{player.name}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.position}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#a0aec0' }}>{player.country}</div>
                                    {playerToRemove?.id === player.id && (
                                        <div style={{ marginTop: '0.5rem', color: '#f56565', fontWeight: 'bold', fontSize: '0.75rem' }}>✓ To Remove</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bench */}
                    {bench.length > 0 && (
                        <div>
                            <div style={{ fontSize: '0.95rem', fontWeight: '600', color: '#cbd5e0', marginBottom: '1rem' }}>
                                Bench ({bench.length} Players)
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
                                {bench.map(player => (
                                    <div key={player.id} style={{
                                        backgroundColor: '#1a202c',
                                        padding: '1rem',
                                        borderRadius: '6px',
                                        border: '1px solid #4a5568',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        textAlign: 'center',
                                        opacity: playerToRemove?.id === player.id ? 0.6 : 1,
                                    }} onClick={() => setPlayerToRemove(player)}>
                                        <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.position}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#a0aec0' }}>{player.country}</div>
                                        {playerToRemove?.id === player.id && (
                                            <div style={{ marginTop: '0.5rem', color: '#f56565', fontWeight: 'bold', fontSize: '0.75rem' }}>✓ To Remove</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right: Available Players */}
                <div className="available-players-transfer">
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1rem', color: '#e2e8f0' }}>
                        Available Players
                    </div>

                    {message && <div className="success" style={{ marginBottom: '1rem' }}>{message}</div>}

                    {/* Filters */}
                    <div style={{ marginBottom: '1rem' }}>
                        <div style={{ marginBottom: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                                className={`filter-btn ${!selectedCountry ? 'active' : ''}`}
                                onClick={() => setSelectedCountry(null)}
                                style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                            >
                                All Countries
                            </button>
                            {countries.map(country => (
                                <button
                                    key={country}
                                    className={`filter-btn ${selectedCountry === country ? 'active' : ''}`}
                                    onClick={() => setSelectedCountry(country)}
                                    style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                                >
                                    {country}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                                className={`filter-btn ${!selectedPosition ? 'active' : ''}`}
                                onClick={() => setSelectedPosition(null)}
                                style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                            >
                                All Positions
                            </button>
                            {positions.map(position => (
                                <button
                                    key={position}
                                    className={`filter-btn ${selectedPosition === position ? 'active' : ''}`}
                                    onClick={() => setSelectedPosition(position)}
                                    style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                                >
                                    {position}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Players List */}
                    <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                        {availablePlayers.length > 0 ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem' }}>
                                {availablePlayers.map(player => (
                                    <div
                                        key={player.id}
                                        style={{
                                            backgroundColor: '#2d3748',
                                            padding: '1rem',
                                            borderRadius: '6px',
                                            border: '1px solid #4a5568',
                                            cursor: playerToRemove ? 'pointer' : 'default',
                                            transition: 'all 0.2s',
                                            textAlign: 'center',
                                            opacity: playerToRemove ? 1 : 0.8,
                                        }}
                                        onClick={() => playerToRemove && handleMakeTransfer(player)}
                                    >
                                        <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#e2e8f0' }}>{player.name}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#a0aec0', marginTop: '0.25rem' }}>{player.position}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#a0aec0' }}>{player.country}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#38ef7d', marginTop: '0.5rem', fontWeight: 'bold' }}>${player.price.toFixed(1)}M</div>
                                        {playerToRemove ? (
                                            <button className="primary-btn" style={{ marginTop: '0.5rem', fontSize: '0.75rem', padding: '0.25rem 0.5rem', width: '100%' }}>
                                                Get {player.name}
                                            </button>
                                        ) : (
                                            <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#a0aec0' }}>
                                                Select a player to remove
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', color: '#a0aec0', padding: '2rem' }}>
                                No available players matching your filters
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// League Hub Component - Create or Join League
function LeagueHub({ inLeague, setInLeague, userTeam }) {
    const [activeTab, setActiveTab] = useState('join');
    const [leagueName, setLeagueName] = useState('');
    const [leagueCode, setLeagueCode] = useState('');
    const [leagueType, setLeagueType] = useState('public');
    const [createdCode, setCreatedCode] = useState('');
    const [joinError, setJoinError] = useState('');
    const [showMessage, setShowMessage] = useState('');

    const handleCreateLeague = () => {
        if (!leagueName.trim()) {
            setJoinError('Please enter a league name');
            return;
        }

        const code = 'LEG' + Math.random().toString(36).substr(2, 9).toUpperCase();
        setCreatedCode(code);
        setShowMessage(`✅ League "${leagueName}" created! Code: ${code}`);
        setInLeague(true);
        setLeagueName('');
        setTimeout(() => setShowMessage(''), 3000);
    };

    const handleJoinLeague = () => {
        if (!leagueCode.trim()) {
            setJoinError('Please enter a league code');
            return;
        }

        const batsmenCount = userTeam.filter(p => p.position === 'Batsman').length;
        const bowlersCount = userTeam.filter(p => p.position === 'Bowler').length;
        const allroundersCount = userTeam.filter(p => p.position === 'All-rounder').length;
        const keeperCount = userTeam.filter(p => p.position === 'Wicket Keeper').length;

        const validSquad = userTeam.length === 15 && batsmenCount === 5 && bowlersCount === 5 && allroundersCount === 3 && keeperCount === 2;
        if (!validSquad) {
            setJoinError('⚠️ Complete your squad with: 5 Batsmen, 5 Bowlers, 3 All-rounders, 2 Wicket Keepers');
            return;
        }

        setShowMessage(`✅ Successfully joined league: ${leagueCode}`);
        setInLeague(true);
        setLeagueCode('');
        setJoinError('');
        setTimeout(() => setShowMessage(''), 3000);
    };

    if (inLeague) {
        return (
            <div className="league-hub">
                <div className="hub-header">
                    <h2>🏆 Your League</h2>
                    <button 
                        className="secondary-btn"
                        onClick={() => {
                            setInLeague(false);
                            setCreatedCode('');
                        }}
                    >
                        Leave League
                    </button>
                </div>

                <div className="league-card">
                    <div className="card-section">
                        <div className="card-label">League Code</div>
                        <div className="card-value" style={{ 
                            fontFamily: 'monospace', 
                            fontSize: '1.2rem',
                            padding: '0.75rem',
                            backgroundColor: '#2d3748',
                            borderRadius: '4px',
                            textAlign: 'center',
                            letterSpacing: '2px'
                        }}>
                            {createdCode || leagueCode}
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#a0aec0', marginTop: '0.5rem' }}>
                            Share this code with friends to invite them to your league
                        </p>
                    </div>
                </div>

                <div className="league-stats">
                    <div className="stat">
                        <span className="stat-label">Members</span>
                        <span className="stat-value">1</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Your Rank</span>
                        <span className="stat-value">#1</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Total Points</span>
                        <span className="stat-value">0</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="league-hub">
            <h2>⚽ League Hub</h2>
            <p style={{ color: '#cbd5e0', marginBottom: '2rem' }}>Create your own league or join an existing one to compete with friends!</p>

            <div className="hub-tabs">
                <button
                    className={`hub-tab ${activeTab === 'join' ? 'active' : ''}`}
                    onClick={() => {
                        setActiveTab('join');
                        setJoinError('');
                    }}
                >
                    Join League
                </button>
                <button
                    className={`hub-tab ${activeTab === 'create' ? 'active' : ''}`}
                    onClick={() => {
                        setActiveTab('create');
                        setJoinError('');
                    }}
                >
                    Create League
                </button>
            </div>

            {activeTab === 'join' && (
                <div className="league-widget">
                    <div className="widget-title">🔗 Join Existing League</div>
                    
                    <div className="form-group">
                        <label>League Code</label>
                        <input
                            type="text"
                            value={leagueCode}
                            onChange={(e) => setLeagueCode(e.target.value.toUpperCase())}
                            placeholder="Enter 10-digit league code..."
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                backgroundColor: '#2d3748',
                                color: '#ffffff',
                                border: '1px solid #4a5568',
                                borderRadius: '4px',
                                fontSize: '1rem',
                                fontFamily: 'monospace',
                                letterSpacing: '1px'
                            }}
                        />
                    </div>

                    {joinError && (
                        <div style={{
                            padding: '0.75rem',
                            backgroundColor: '#742a2a',
                            color: '#fed7d7',
                            borderRadius: '4px',
                            marginBottom: '1rem',
                            fontSize: '0.9rem'
                        }}>
                            {joinError}
                        </div>
                    )}

                    <button
                        className="primary-btn"
                        onClick={handleJoinLeague}
                        style={{ width: '100%', padding: '0.75rem' }}
                    >
                        Join League
                    </button>

                    <div style={{ 
                        marginTop: '1.5rem', 
                        padding: '1rem', 
                        backgroundColor: '#2d3748', 
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        color: '#cbd5e0'
                    }}>
                        <strong>💡 Tip:</strong> Ask friends for their league code to join their competition!
                    </div>
                </div>
            )}

            {activeTab === 'create' && (
                <div className="league-widget">
                    <div className="widget-title">✨ Create New League</div>
                    
                    <div className="form-group">
                        <label>League Name</label>
                        <input
                            type="text"
                            value={leagueName}
                            onChange={(e) => setLeagueName(e.target.value)}
                            placeholder="e.g., Office Cricket League..."
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                backgroundColor: '#2d3748',
                                color: '#ffffff',
                                border: '1px solid #4a5568',
                                borderRadius: '4px',
                                fontSize: '1rem'
                            }}
                        />
                    </div>

                    <div className="form-group">
                        <label>League Type</label>
                        <select
                            value={leagueType}
                            onChange={(e) => setLeagueType(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                backgroundColor: '#2d3748',
                                color: '#ffffff',
                                border: '1px solid #4a5568',
                                borderRadius: '4px',
                                fontSize: '1rem'
                            }}
                        >
                            <option value="public">Public (Anyone can join)</option>
                            <option value="private">Private (Invite only)</option>
                            <option value="friends">Friends Only</option>
                        </select>
                    </div>

                    {joinError && (
                        <div style={{
                            padding: '0.75rem',
                            backgroundColor: '#742a2a',
                            color: '#fed7d7',
                            borderRadius: '4px',
                            marginBottom: '1rem',
                            fontSize: '0.9rem'
                        }}>
                            {joinError}
                        </div>
                    )}

                    <button
                        className="primary-btn"
                        onClick={handleCreateLeague}
                        style={{ width: '100%', padding: '0.75rem' }}
                    >
                        Create League
                    </button>

                    <div style={{ 
                        marginTop: '1.5rem', 
                        padding: '1rem', 
                        backgroundColor: '#2d3748', 
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        color: '#cbd5e0'
                    }}>
                        <strong>📋 League Benefits:</strong>
                        <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                            <li>Compete with friends</li>
                            <li>Weekly rankings</li>
                            <li>Head-to-head matchups</li>
                            <li>Chat with league members</li>
                        </ul>
                    </div>
                </div>
            )}

            {showMessage && (
                <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    backgroundColor: '#22543d',
                    color: '#9ae6b4',
                    borderRadius: '4px',
                    textAlign: 'center',
                    fontWeight: 'bold'
                }}>
                    {showMessage}
                </div>
            )}
        </div>
    );
}

// League Rankings Component
function LeagueRankings({ displayName }) {
    const [selectedLeague, setSelectedLeague] = useState('global');
    
    // Mock league data with display names
    const MOCK_LEAGUE_DATA = [
        { id: 1, rank: 1, manager: displayName || 'You', team: 'Dream XI', points: 1250, players: 15, transfers: 1 },
        { id: 2, rank: 2, manager: 'Virat King', team: 'Royal Challengers', points: 1189, players: 15, transfers: 2 },
        { id: 3, rank: 3, manager: 'Cricket Master', team: 'Mumbai Fighters', points: 1156, players: 15, transfers: 1 },
        { id: 4, rank: 4, manager: 'Bat & Ball', team: 'Delhi Warriors', points: 1098, players: 15, transfers: 3 },
        { id: 5, rank: 5, manager: 'Fast Bowler', team: 'Kolkata Knights', points: 1045, players: 15, transfers: 2 },
        { id: 6, rank: 6, manager: 'Spin King', team: 'Rajasthan Royals', points: 987, players: 14, transfers: 1 },
        { id: 7, rank: 7, manager: 'Six Hitter', team: 'Punjab Kings', points: 945, players: 15, transfers: 4 },
        { id: 8, rank: 8, manager: 'Run Maker', team: 'Sunrisers', points: 892, players: 15, transfers: 2 },
    ];

    return (
        <div className="league-container">
            <div className="league-tabs">
                <button
                    className={`league-tab ${selectedLeague === 'global' ? 'active' : ''}`}
                    onClick={() => setSelectedLeague('global')}
                >
                    Global Rankings
                </button>
                <button
                    className={`league-tab ${selectedLeague === 'country' ? 'active' : ''}`}
                    onClick={() => setSelectedLeague('country')}
                >
                    Country Rankings
                </button>
                <button
                    className={`league-tab ${selectedLeague === 'friends' ? 'active' : ''}`}
                    onClick={() => setSelectedLeague('friends')}
                >
                    Friends League
                </button>
            </div>

            <div className="league-table">
                <div className="league-table-header">
                    <div>Rank</div>
                    <div className="league-column name">Manager</div>
                    <div className="league-column">Team</div>
                    <div className="league-column">Points</div>
                    <div className="league-column">Players</div>
                    <div className="league-column">Transfers</div>
                </div>

                {selectedLeague === 'friends' ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#a0aec0' }}>
                        <p>You're not part of any friends league yet.</p>
                        <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Join or create a league to see rankings here.</p>
                    </div>
                ) : (
                    MOCK_LEAGUE_DATA.map((entry, idx) => (
                        <div
                            key={entry.id}
                            className={`league-table-row ${idx === 0 ? 'highlight' : ''}`}
                    >
                        <div>
                            <div className="rank-badge">{entry.rank}</div>
                        </div>
                        <div className="league-column name">
                            <div className="manager-name">
                                <div className="manager-icon">{entry.manager.charAt(0)}</div>
                                <span>{entry.manager}</span>
                            </div>
                        </div>
                        <div className="league-column">{entry.team}</div>
                        <div className="league-column points-highlight">{entry.points}</div>
                        <div className="league-column">{entry.players}/15</div>
                        <div className="league-column">{entry.transfers}</div>
                    </div>
                    ))
                )}
            </div>
        </div>
    );
}

// Main App Component
function App() {
    const [currentPage, setCurrentPage] = useState('dashboard');
    const [userTeam, setUserTeam] = useState([]);
    const [userBudget, setUserBudget] = useState(100);
    const [transfers, setTransfers] = useState(1);
    const [transferPenalty, setTransferPenalty] = useState(0);
    const [inLeague, setInLeague] = useState(false);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);

    // Check for existing user on mount
    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
            setUser(JSON.parse(savedUser));
        }
        setLoading(false);
    }, []);

    // Load players after user is set and merge latest points into saved team
    useEffect(() => {
        if (!user) return;

        (async () => {
            try {
                // Ensure PLAYERS is populated before loading saved team
                await loadPlayers();

                // load saved team from backend (session-persisted)
                const res = await fetch('/api/team');
                const data = await res.json();
                if (data && data.team) {
                    // Merge latest points from PLAYERS into the saved team
                    const latestById = {};
                    PLAYERS.forEach(p => { latestById[p.id] = p; });

                    const mergedTeam = (data.team || []).map(tp => {
                        const updated = latestById[tp.id];
                        return updated ? { ...tp, points: updated.points || 0 } : tp;
                    });

                    setUserTeam(mergedTeam);
                    if (typeof data.budget !== 'undefined') setUserBudget(data.budget);
                    // Load transfer history and penalty from backend
                    if (data.transfer_history) {
                        // Transfer history will be loaded into state when Transfers component mounts
                    }
                    if (typeof data.transfer_penalty !== 'undefined') {
                        setTransferPenalty(data.transfer_penalty);
                    }
                }
            } catch (err) {
                console.error('Failed to load players or saved team', err);
            }
        })();
    }, [user]);

    const handleAuthenticate = (userData) => {
        setUser(userData);
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        setUser(null);
        setUserTeam([]);
        setUserBudget(100);
        setTransfers(1);
        setInLeague(false);
        setCurrentPage('dashboard');
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '50px', fontSize: '18px' }}>
                Loading... 🏏
            </div>
        );
    }

    // Show auth page if not logged in
    if (!user) {
        return <AuthPage onAuthenticate={handleAuthenticate} />;
    }

    return (
        <div>
            <nav>
                <div className="logo">⚡ T20 Fantasy 2026</div>
                <ul className="nav-links">
                    <button
                        className={currentPage === 'dashboard' ? 'active' : ''}
                        onClick={() => setCurrentPage('dashboard')}
                    >
                        Dashboard
                    </button>
                    <button
                        className={currentPage === 'pick-team' ? 'active' : ''}
                        onClick={() => setCurrentPage('pick-team')}
                    >
                        Pick Team
                    </button>
                    <button
                        className={currentPage === 'current-team' ? 'active' : ''}
                        onClick={() => setCurrentPage('current-team')}
                    >
                        Your Team
                    </button>
                    <button
                        className={currentPage === 'transfers' ? 'active' : ''}
                        onClick={() => setCurrentPage('transfers')}
                    >
                        Transfers
                    </button>
                    <button
                        className={currentPage === 'rankings' ? 'active' : ''}
                        onClick={() => setCurrentPage('rankings')}
                    >
                        Rankings
                    </button>
                    <button
                        className={currentPage === 'league' ? 'active' : ''}
                        onClick={() => setCurrentPage('league')}
                    >
                        League
                    </button>
                </ul>
                <div className="user-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ textAlign: 'right', fontSize: '0.9rem' }}>
                            <div style={{ color: '#38ef7d', fontWeight: 'bold' }}>{user.displayName}</div>
                            <div style={{ color: '#a0aec0', fontSize: '0.8rem' }}>{user.email}</div>
                        </div>
                        <button
                            className="logout-btn"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </div>
                    <div className="budget-display">Budget: ${(userBudget).toFixed(1)}M</div>
                    <div className="squad-display">Squad: {userTeam.length}/15</div>
                </div>
            </nav>

            <div className="container">
                {currentPage === 'dashboard' && (
                    <Dashboard 
                        userTeam={userTeam}
                        setUserTeam={setUserTeam}
                        userBudget={userBudget} 
                        userPoints={calculateTeamPoints(userTeam, transferPenalty)} 
                        transfers={transfers}
                        transferPenalty={transferPenalty}
                        inLeague={inLeague}
                        displayName={user.displayName}
                    />
                )}
                {currentPage === 'pick-team' && (
                    <TeamPicker
                        userTeam={userTeam}
                        setUserTeam={setUserTeam}
                        userBudget={userBudget}
                        setUserBudget={setUserBudget}
                    />
                )}
                {currentPage === 'current-team' && (
                    <CurrentTeam userTeam={userTeam} setUserTeam={setUserTeam} />
                )}
                {currentPage === 'transfers' && (
                    <Transfers userTeam={userTeam} setUserTeam={setUserTeam} userBudget={userBudget} setUserBudget={setUserBudget} transferPenalty={transferPenalty} setTransferPenalty={setTransferPenalty} availableTransfers={transfers} />
                )}
                {currentPage === 'rankings' && (
                    <LeagueRankings displayName={user.displayName} />
                )}
                {currentPage === 'league' && (
                    <LeagueHub inLeague={inLeague} setInLeague={setInLeague} userTeam={userTeam} />
                )}
            </div>
        </div>
    );
}

ReactDOM.render(<App />, document.getElementById('root'));
