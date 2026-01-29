"""
Live Match Polling Service
Continuously monitors live matches and updates player stats in real-time
Runs in background thread
"""

import threading
import time
import json
from datetime import datetime
from cricket_api_client import api_client, mock_simulator
from scoring import calculate_total_points

class LiveMatchService:
    """Service for live match polling and updates"""
    
    def __init__(self):
        self.active_matches = {}
        self.polling_interval = 30  # seconds
        self.is_running = False
        self.thread = None
        self.data_file = 'data.json'
    
    def start(self):
        """Start the polling service"""
        if not self.is_running:
            self.is_running = True
            self.thread = threading.Thread(target=self._poll_loop, daemon=True)
            self.thread.start()
            print("✓ Live Match Service started")
    
    def stop(self):
        """Stop the polling service"""
        self.is_running = False
        print("✓ Live Match Service stopped")
    
    def _poll_loop(self):
        """Main polling loop - runs in background"""
        while self.is_running:
            try:
                self._update_live_matches()
            except Exception as e:
                print(f"Error in poll loop: {e}")
            
            time.sleep(self.polling_interval)
    
    def _update_live_matches(self):
        """Check and update all live matches"""
        try:
            with open(self.data_file, 'r') as f:
                data = json.load(f)
            
            matches = data.get('matches', [])
            
            for match in matches:
                if match.get('status') == 'live' and not match.get('points_awarded'):
                    self._update_match(match)
            
            with open(self.data_file, 'w') as f:
                json.dump(data, f, indent=2)
        
        except Exception as e:
            print(f"Error updating matches: {e}")
    
    def _update_match(self, match):
        """Update a specific live match with latest stats"""
        try:
            match_id = match.get('match_id')
            
            # Simulate or fetch live data
            live_data = mock_simulator.simulate_ball()
            
            # Update match metadata
            match['current_run_rate'] = live_data.get('current_run_rate', 0)
            match['total_runs'] = live_data.get('total_runs', 0)
            match['wickets'] = live_data.get('wickets', 0)
            match['overs'] = f"{live_data.get('over', 0)}.{live_data.get('ball', 0)}"
            match['last_updated'] = datetime.now().isoformat()
            match['live_status'] = live_data.get('outcome', 'ongoing')
            
            # Auto-allocate points if match ends (20 overs reached)
            if live_data.get('over', 0) >= 20:
                self._complete_match(match)
        
        except Exception as e:
            print(f"Error updating match {match.get('match_id')}: {e}")
    
    def _complete_match(self, match):
        """Auto-complete a match when it ends"""
        try:
            if not match.get('points_awarded'):
                # Calculate points from recorded performances
                player_points = {}
                performances = match.get('player_performances', {})
                
                for player_id, stats in performances.items():
                    points_breakdown = calculate_total_points(stats)
                    player_points[player_id] = points_breakdown['total_points']
                
                # Mark match as completed
                match['allocated_points'] = player_points
                match['points_awarded'] = True
                match['status'] = 'completed'
                match['completed_at'] = datetime.now().isoformat()
                
                print(f"✓ Match {match.get('match_id')} auto-completed with {len(player_points)} points")
        
        except Exception as e:
            print(f"Error completing match: {e}")
    
    def start_live_match(self, match_id):
        """Manually start live polling for a match"""
        try:
            with open(self.data_file, 'r') as f:
                data = json.load(f)
            
            matches = data.get('matches', [])
            for match in matches:
                if match['match_id'] == match_id:
                    match['status'] = 'live'
                    match['started_at'] = datetime.now().isoformat()
                    # Reset simulator for new match
                    mock_simulator.match_state = {
                        'over': 0, 'ball': 0, 'runs': 0, 'wickets': 0,
                        'strike_rate': 0, 'current_run_rate': 0
                    }
                    
                    with open(self.data_file, 'w') as f:
                        json.dump(data, f, indent=2)
                    
                    print(f"✓ Match {match_id} started (live polling)")
                    return {'status': 'success', 'message': f'Live polling started for match {match_id}'}
            
            return {'status': 'error', 'message': 'Match not found'}
        
        except Exception as e:
            return {'status': 'error', 'message': str(e)}
    
    def get_live_match_state(self, match_id):
        """Get current state of a live match"""
        try:
            with open(self.data_file, 'r') as f:
                data = json.load(f)
            
            matches = data.get('matches', [])
            for match in matches:
                if match['match_id'] == match_id and match.get('status') == 'live':
                    return {
                        'status': 'success',
                        'match_id': match_id,
                        'overs': match.get('overs', '0.0'),
                        'runs': match.get('total_runs', 0),
                        'wickets': match.get('wickets', 0),
                        'run_rate': match.get('current_run_rate', 0),
                        'live_status': match.get('live_status', 'ongoing'),
                        'updated_at': match.get('last_updated', '')
                    }
            
            return {'status': 'error', 'message': 'Match not live'}
        
        except Exception as e:
            return {'status': 'error', 'message': str(e)}
    
    def get_upcoming_matches_from_api(self):
        """Fetch upcoming matches from cricket API"""
        try:
            matches = api_client.get_live_matches()
            return {'status': 'success', 'matches': matches}
        except Exception as e:
            return {'status': 'error', 'message': str(e)}


# Global service instance
live_service = LiveMatchService()
