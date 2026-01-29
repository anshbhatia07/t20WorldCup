"""
Match Management Module
Handles match data, player performance tracking, and points allocation
"""

from datetime import datetime
from scoring import calculate_total_points


class Match:
    """Represents a T20 cricket match"""
    
    def __init__(self, match_id, team1, team2, match_date, status='upcoming'):
        self.match_id = match_id
        self.team1 = team1
        self.team2 = team2
        self.match_date = match_date
        self.status = status  # upcoming, live, completed
        self.winner = None
        self.player_performances = {}  # {player_id: {stats}}
        self.points_awarded = False
    
    def to_dict(self):
        """Convert match to dictionary"""
        return {
            'match_id': self.match_id,
            'team1': self.team1,
            'team2': self.team2,
            'match_date': self.match_date,
            'status': self.status,
            'winner': self.winner,
            'player_performances': self.player_performances,
            'points_awarded': self.points_awarded
        }
    
    @staticmethod
    def from_dict(data):
        """Create match from dictionary"""
        match = Match(
            data['match_id'],
            data['team1'],
            data['team2'],
            data['match_date'],
            data.get('status', 'upcoming')
        )
        match.winner = data.get('winner')
        match.player_performances = data.get('player_performances', {})
        match.points_awarded = data.get('points_awarded', False)
        return match


class MatchManager:
    """Manages all matches and point allocations"""
    
    def __init__(self, matches_list=None):
        self.matches = matches_list or []
    
    def add_match(self, match):
        """Add a new match"""
        self.matches.append(match)
    
    def update_player_performance(self, match_id, player_id, stats):
        """
        Update player performance stats for a match
        
        stats format: {
            'runs': int,
            'boundaries': int,
            'sixes': int,
            'duck': bool,
            'wickets': int,
            'maidens': int,
            'runs_conceded': int,
            'catches': int,
            'stumpings': int,
            'runouts': int
        }
        """
        for match in self.matches:
            if match.match_id == match_id:
                match.player_performances[str(player_id)] = stats
                match.status = 'live'
                return True
        return False
    
    def allocate_points(self, match_id, player_points):
        """
        Allocate calculated points to players
        
        player_points format: {
            player_id: points_value
        }
        """
        for match in self.matches:
            if match.match_id == match_id:
                if match.points_awarded:
                    return {'status': 'error', 'message': 'Points already awarded'}
                
                match.points_awarded = True
                match.status = 'completed'
                return {
                    'status': 'success',
                    'message': f'Points awarded for match {match_id}',
                    'match_id': match_id
                }
        return {'status': 'error', 'message': 'Match not found'}
    
    def get_match(self, match_id):
        """Get match by ID"""
        for match in self.matches:
            if match.match_id == match_id:
                return match
        return None
    
    def get_completed_matches(self):
        """Get all completed matches"""
        return [m for m in self.matches if m.status == 'completed']
    
    def get_upcoming_matches(self):
        """Get all upcoming matches"""
        return [m for m in self.matches if m.status == 'upcoming']
    
    def get_live_matches(self):
        """Get all live matches"""
        return [m for m in self.matches if m.status == 'live']
    
    def to_dict(self):
        """Convert all matches to dictionary list"""
        return [m.to_dict() for m in self.matches]
    
    @staticmethod
    def from_dict(data):
        """Create manager from dictionary list"""
        manager = MatchManager()
        for match_data in data:
            manager.add_match(Match.from_dict(match_data))
        return manager


def calculate_player_points_from_performance(player_stats):
    """
    Calculate total points from player performance
    Returns breakdown and total
    """
    points_breakdown = calculate_total_points(player_stats)
    return points_breakdown
