from flask import Flask, render_template, jsonify, request
import sqlite3
import urllib.request
import json
from datetime import datetime

app = Flask(__name__)

DATABASE = "quotes.db"


# ---------------- DATABASE ----------------

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS quotes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            quote TEXT NOT NULL,
            author TEXT NOT NULL,
            is_favorite INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# ---------------- HOME ----------------

@app.route("/")
def home():
    return render_template("index.html")


# ---------------- RANDOM QUOTE API ----------------

@app.route("/api/quote", methods=["GET"])
def get_random_quote():

    try:
        url = "https://dummyjson.com/quotes/random"

        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0"}
        )

        with urllib.request.urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode("utf-8"))

        quote = data["quote"]
        author = data["author"]

        conn = get_db()

        conn.execute("""
            INSERT INTO quotes (quote, author, created_at)
            VALUES (?, ?, ?)
        """, (
            quote,
            author,
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ))

        conn.commit()
        conn.close()

        return jsonify({
            "success": True,
            "quote": quote,
            "author": author
        })

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to fetch a quote. Please try again."
        }), 503


# ---------------- QUOTE HISTORY ----------------

@app.route("/api/history", methods=["GET"])
def get_history():

    search = request.args.get("search", "").strip()
    favorites_only = request.args.get("favorites", "false") == "true"

    conn = get_db()

    query = "SELECT * FROM quotes WHERE 1=1"
    params = []

    if search:
        query += " AND (quote LIKE ? OR author LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%"])

    if favorites_only:
        query += " AND is_favorite = 1"

    query += " ORDER BY id DESC"

    rows = conn.execute(query, params).fetchall()

    quotes = [dict(row) for row in rows]

    conn.close()

    return jsonify(quotes)


# ---------------- FAVORITE TOGGLE ----------------

@app.route("/api/favorite/<int:quote_id>", methods=["POST"])
def toggle_favorite(quote_id):

    conn = get_db()

    quote = conn.execute(
        "SELECT * FROM quotes WHERE id = ?",
        (quote_id,)
    ).fetchone()

    if not quote:
        conn.close()
        return jsonify({"success": False, "message": "Quote not found"}), 404

    new_status = 0 if quote["is_favorite"] else 1

    conn.execute(
        "UPDATE quotes SET is_favorite = ? WHERE id = ?",
        (new_status, quote_id)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "is_favorite": new_status
    })


# ---------------- DELETE QUOTE ----------------

@app.route("/api/delete/<int:quote_id>", methods=["DELETE"])
def delete_quote(quote_id):

    conn = get_db()

    cursor = conn.execute(
        "DELETE FROM quotes WHERE id = ?",
        (quote_id,)
    )

    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        return jsonify({
            "success": False,
            "message": "Quote not found"
        }), 404

    return jsonify({"success": True})


# ---------------- STATISTICS ----------------

@app.route("/api/stats", methods=["GET"])
def get_stats():

    conn = get_db()

    total = conn.execute(
        "SELECT COUNT(*) FROM quotes"
    ).fetchone()[0]

    favorites = conn.execute(
        "SELECT COUNT(*) FROM quotes WHERE is_favorite = 1"
    ).fetchone()[0]

    conn.close()

    return jsonify({
        "total": total,
        "favorites": favorites
    })


# ---------------- RUN APPLICATION ----------------

if __name__ == "__main__":
    initialize_database()
    app.run(debug=True)