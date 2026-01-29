#!/usr/bin/env python3
"""
T20 Fantasy World Cup 2026 - Python Flask Application
A fantasy cricket team building application with backend support for future functionalities.
"""

from flask import Flask, jsonify, request, session
import webbrowser
import threading
import time
import os
import json
from datetime import datetime

app = Flask(__name__, static_folder='.', static_url_path='')

# Secret key for session management
app.secret_key = 'your_secret_key_change_this_in_production'

# Load player database and league data from JSON file
def load_data():
    """Load players and league data from data.json"""
    with open('data.json', 'r') as f:
        data = json.load(f)
    players = data.get('players', [])
    leagues = data.get('leagues', [])
    return players, leagues

def save_leagues(leagues):
    """Save leagues data to data.json"""
    with open('data.json', 'r') as f:
        data = json.load(f)
    data['leagues'] = leagues
    with open('data.json', 'w') as f:
        json.dump(data, f, indent=2)

def save_players_with_points(players):
    """Save players data (including points) to data.json"""
    with open('data.json', 'r') as f:
        data = json.load(f)
    data['players'] = players
    with open('data.json', 'w') as f:
        json.dump(data, f, indent=2)

# Initialize global variables for players and leagues
PLAYERS = []
LEAGUE_DATA = []

def initialize_data():
    """Initialize players and league data from JSON file"""
    global PLAYERS, LEAGUE_DATA
    PLAYERS, LEAGUE_DATA = load_data()


# Routes
@app.route('/')
def index():
    """Render the main page"""
    with open('index.html', 'r') as f:
        return f.read()


@app.route('/api/players')
def get_players():
    """API endpoint to get all players"""
    return jsonify(PLAYERS)


@app.route('/api/leagues')
def get_leagues():
    """API endpoint to get league data"""
    return jsonify(LEAGUE_DATA)


@app.route('/api/leagues', methods=['POST'])
def create_league():
    """API endpoint to create a new league"""
    global LEAGUE_DATA
    data = request.get_json()
    
    new_league = {
        'id': len(LEAGUE_DATA) + 1,
        'name': data.get('name'),
        'manager': data.get('manager'),
        'members': data.get('members', []),
        'created_at': datetime.now().isoformat()
    }
    
    LEAGUE_DATA.append(new_league)
    save_leagues(LEAGUE_DATA)
    
    return jsonify({'status': 'success', 'league': new_league}), 201


@app.route('/api/team', methods=['GET', 'POST'])
def manage_team():
    """API endpoint to manage user team"""
    if request.method == 'POST':
        data = request.get_json()
        session['team'] = data.get('team', [])
        # budget is stored in same units as frontend (e.g., 100 means $100M)
        session['budget'] = data.get('budget', session.get('budget', 100))
        # Store transfer history and penalty
        session['transfer_history'] = data.get('transfer_history', session.get('transfer_history', []))
        session['transfer_penalty'] = data.get('transfer_penalty', session.get('transfer_penalty', 0))
        return jsonify({'status': 'success', 'message': 'Team saved'})

    team = session.get('team', [])
    budget = session.get('budget', 100)
    transfer_history = session.get('transfer_history', [])
    transfer_penalty = session.get('transfer_penalty', 0)
    return jsonify({
        'team': team, 
        'budget': budget,
        'transfer_history': transfer_history,
        'transfer_penalty': transfer_penalty
    })


@app.route('/api/points/import-from-excel', methods=['POST'])
def import_points_from_excel():
    """Import player points from Excel file (player_points.xlsx)
    Reads from all country sheets and updates points for all players"""
    try:
        import pandas as pd
        import os
        
        # Get the directory where main.py is located
        app_dir = os.path.dirname(os.path.abspath(__file__))
        excel_path = os.path.join(app_dir, 'player_points.xlsx')
        
        # Check if file exists
        if not os.path.exists(excel_path):
            return jsonify({
                'status': 'error',
                'message': f'player_points.xlsx not found at {excel_path}. Please create it with columns: Player Name, Points'
            }), 404
        
        # Load current players
        with open('data.json', 'r') as f:
            data = json.load(f)
        
        players = data.get('players', [])
        points_updated = 0
        not_found = []
        
        # Read all sheets from Excel file
        try:
            excel_file = pd.ExcelFile(excel_path)
            sheet_names = excel_file.sheet_names
            print(f"Reading {len(sheet_names)} sheets from Excel: {sheet_names}")
        except Exception as read_err:
            return jsonify({
                'status': 'error',
                'message': f'Failed to read Excel file: {str(read_err)}'
            }), 400
        
        # Process each sheet (each country)
        for sheet_name in sheet_names:
            try:
                df = pd.read_excel(excel_path, sheet_name=sheet_name)
            except Exception as sheet_err:
                print(f"Warning: Could not read sheet {sheet_name}: {sheet_err}")
                continue
            
            # Validate columns
            if 'Player Name' not in df.columns or 'Points' not in df.columns:
                print(f"Warning: Sheet '{sheet_name}' missing 'Player Name' or 'Points' columns")
                continue
            
            # Update points for matching players in this sheet
            for idx, row in df.iterrows():
                player_name = str(row['Player Name']).strip()
                points_value = row['Points']
                
                # Skip empty names or NaN points
                if not player_name or pd.isna(points_value):
                    continue
                
                try:
                    points = float(points_value)
                except (ValueError, TypeError):
                    continue
                
                # Find and update player by name
                found = False
                for player in players:
                    if player.get('name', '').strip().lower() == player_name.lower():
                        player['points'] = points
                        points_updated += 1
                        found = True
                        break
                
                if not found:
                    if player_name not in not_found:
                        not_found.append(player_name)
        
        # Save updated players
        save_players_with_points(players)
        
        # Reload global PLAYERS
        global PLAYERS
        PLAYERS, _ = load_data()
        
        message = f'Points imported successfully. Updated {points_updated} players from {len(sheet_names)} sheets'
        if not_found and len(not_found) <= 5:
            message += f'. Not found: {", ".join(not_found[:5])}'
        elif not_found:
            message += f'. {len(not_found)} players not found'
        
        return jsonify({
            'status': 'success',
            'message': message,
            'updated': points_updated,
            'sheets_read': len(sheet_names),
            'not_found_count': len(not_found)
        })
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'status': 'error',
            'message': f'Error: {str(e)}'
        }), 400


@app.route('/api/health')
def health_check():
    """Health check endpoint for backend verification"""
    return jsonify({
        'status': 'running',
        'timestamp': datetime.now().isoformat(),
        'message': 'T20 Fantasy Backend is running successfully!'
    })


# ============ POINT ALLOCATION ENDPOINTS ============

@app.route('/api/matches')
def get_matches():
    """Get all matches"""
    try:
        with open('data.json', 'r') as f:
            data = json.load(f)
        matches = data.get('matches', [])
        return jsonify(matches)
    except:
        return jsonify([])


@app.route('/api/matches', methods=['POST'])
def create_match():
    """Create a new match"""
    try:
        data = request.get_json()
        with open('data.json', 'r') as f:
            file_data = json.load(f)
        
        matches = file_data.get('matches', [])
        new_match = {
            'match_id': len(matches) + 1,
            'team1': data.get('team1'),
            'team2': data.get('team2'),
            'match_date': data.get('match_date'),
            'status': 'upcoming',
            'player_performances': {},
            'points_awarded': False
        }
        
        matches.append(new_match)
        file_data['matches'] = matches
        
        with open('data.json', 'w') as f:
            json.dump(file_data, f, indent=2)
        
        return jsonify({'status': 'success', 'match': new_match}), 201
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/matches/<int:match_id>/performance', methods=['POST'])
def update_player_performance(match_id):
    """Update player performance stats for a match"""
    try:
        data = request.get_json()
        player_id = data.get('player_id')
        stats = data.get('stats')
        
        with open('data.json', 'r') as f:
            file_data = json.load(f)
        
        matches = file_data.get('matches', [])
        for match in matches:
            if match['match_id'] == match_id:
                if 'player_performances' not in match:
                    match['player_performances'] = {}
                
                match['player_performances'][str(player_id)] = stats
                match['status'] = 'live'
                
                with open('data.json', 'w') as f:
                    json.dump(file_data, f, indent=2)
                
                return jsonify({'status': 'success', 'message': 'Performance updated'})
        
        return jsonify({'status': 'error', 'message': 'Match not found'}), 404
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/matches/<int:match_id>/allocate-points', methods=['POST'])
def allocate_points(match_id):
    """Calculate and allocate points for a match"""
    try:
        from scoring import calculate_total_points
        
        data = request.get_json()
        player_points = data.get('player_points', {})  # {player_id: points}
        
        with open('data.json', 'r') as f:
            file_data = json.load(f)
        
        matches = file_data.get('matches', [])
        for match in matches:
            if match['match_id'] == match_id:
                if match.get('points_awarded'):
                    return jsonify({'status': 'error', 'message': 'Points already awarded'}), 400
                
                # Store allocated points
                match['allocated_points'] = player_points
                match['points_awarded'] = True
                match['status'] = 'completed'
                match['points_awarded_at'] = datetime.now().isoformat()
                
                with open('data.json', 'w') as f:
                    json.dump(file_data, f, indent=2)
                
                return jsonify({
                    'status': 'success',
                    'message': f'Points allocated for match {match_id}',
                    'points_awarded': len(player_points)
                })
        
        return jsonify({'status': 'error', 'message': 'Match not found'}), 404
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/scoring-rules')
def get_scoring_rules():
    """Get T20 fantasy scoring rules"""
    try:
        from scoring import SCORING_RULES
        return jsonify(SCORING_RULES)
    except:
        return jsonify({'status': 'error', 'message': 'Could not load scoring rules'}), 400


@app.route('/api/calculate-points', methods=['POST'])
def calculate_points():
    """Calculate fantasy points from player stats"""
    try:
        from scoring import calculate_total_points
        
        stats = request.get_json()
        points_breakdown = calculate_total_points(stats)
        
        return jsonify({
            'status': 'success',
            'points': points_breakdown
        })
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


# ============ LIVE MATCH ENDPOINTS ============

@app.route('/api/live/start/<int:match_id>', methods=['POST'])
def start_live_match(match_id):
    """Start live polling for a match"""
    try:
        from live_match_service import live_service
        result = live_service.start_live_match(match_id)
        return jsonify(result)
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/live/state/<int:match_id>')
def get_live_state(match_id):
    """Get current state of a live match"""
    try:
        from live_match_service import live_service
        result = live_service.get_live_match_state(match_id)
        return jsonify(result)
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/live/subscribe/<int:match_id>')
def subscribe_live_updates(match_id):
    """Subscribe to live match updates (for polling fallback)"""
    try:
        from websocket_manager import live_update_manager
        
        client_id = request.args.get('client_id', f'client_{match_id}_{datetime.now().timestamp()}')
        result = live_update_manager.subscribe_client(client_id, match_id)
        
        return jsonify({
            'status': 'success',
            'client_id': client_id,
            'message': f'Subscribed to match {match_id} updates'
        })
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/live/status')
def get_live_status():
    """Get status of all live matches and subscriptions"""
    try:
        from websocket_manager import live_update_manager
        from live_match_service import live_service
        
        status = live_update_manager.get_status()
        return jsonify(status)
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/live/upcoming')
def get_upcoming_matches():
    """Fetch upcoming matches from cricket API"""
    try:
        from live_match_service import live_service
        result = live_service.get_upcoming_matches_from_api()
        return jsonify(result)
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


@app.route('/api/live/poll/<int:match_id>')
def poll_match_updates(match_id):
    """Polling endpoint for live updates (no WebSocket fallback)"""
    try:
        from live_match_service import live_service
        
        state = live_service.get_live_match_state(match_id)
        
        # Also return recent events
        if state.get('status') == 'success':
            with open('data.json', 'r') as f:
                data = json.load(f)
            
            matches = data.get('matches', [])
            for match in matches:
                if match['match_id'] == match_id:
                    state['match_data'] = {
                        'team1': match.get('team1'),
                        'team2': match.get('team2'),
                        'performances': match.get('player_performances', {})
                    }
                    break
        
        return jsonify(state)
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


def open_browser():
    """Open browser after a slight delay"""
    time.sleep(1.5)
    webbrowser.open('http://127.0.0.1:5001')


def main():
    """Main entry point - starts the Flask server"""
    # Initialize data before starting the app
    initialize_data()
    
    # Start live match polling service
    try:
        from live_match_service import live_service
        live_service.start()
    except Exception as e:
        print(f"Warning: Could not start live service: {e}")
    
    print("\n" + "="*60)
    print("🏏 T20 Fantasy World Cup 2026")
    print("="*60)
    print(f"Loaded {len(PLAYERS)} players from data.json")
    print("Live Match Service: Active")
    print("Starting Flask server...")
    print("Server running at: http://127.0.0.1:5001")
    print("="*60 + "\n")
    
    # Open browser in a separate thread
    browser_thread = threading.Thread(target=open_browser, daemon=True)
    browser_thread.start()
    
    # Run Flask app
    try:
        app.run(debug=True, host='127.0.0.1', port=5001, use_reloader=False)
    except KeyboardInterrupt:
        print("\n\nServer stopped.")
        # Stop live service on exit
        try:
            from live_match_service import live_service
            live_service.stop()
        except:
            pass


if __name__ == '__main__':
    main()
