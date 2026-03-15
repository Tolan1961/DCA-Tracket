"""
Entry point for Crypto DCA Portfolio Tracker
"""
from app import create_app

app = create_app()

if __name__ == '__main__':
    print("=" * 50)
    print("  Crypto DCA Portfolio Tracker")
    print("=" * 50)
    print("  Open your browser and go to:")
    print("  http://localhost:5003")
    print("=" * 50)

    app.run(host='0.0.0.0', port=5003, debug=True)
