from flask import Flask, request, jsonify
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = Flask(__name__)

docs = [
    "Venue: Main Auditorium. Gate 2 nundi ramp undi. 50 meters straight vellaka left side ramp vastundi. Stairs levu. Wheelchair route confirm ayindi.",
    "Venue: CSE Block Seminar Hall. Main Gate nundi 5 stairs unnayi. Pakkana lift undi kani evening 6 taravata pani cheyyadu. Ramp ledu. Wheelchair users mundu security ki call cheyyali.",
    "Venue: Library Hall. Gate 1 nundi smooth path undi, stairs levu. Ground floor lo lift undi. Accessible washroom kuda ground floor lone undi.",
    "Venue: ECE Block Hall. Gate 3 nundi route lo stairs unnayi, ramp document lo ledu. Lift unda leda confirm ledu. Velle mundu office ki call cheyyandi."
]

vectorizer = TfidfVectorizer()
doc_vectors = vectorizer.fit_transform(docs)

@app.route("/")
def home():
    return """
    <h2>Campus Accessible Route Finder</h2>
    <p>Example: CSE Block Seminar Hall ki wheelchair route unda?</p>
    <input id="q" style="width:400px;padding:10px" placeholder="Venue peru adagandi">
    <button onclick="ask()" style="padding:10px">Ask</button>
    <p id="r" style="background:#eee;padding:15px;width:600px"></p>
    <script>
    async function ask(){
      let res = await fetch('/ask',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({question:document.getElementById('q').value})});
      let data = await res.json();
      document.getElementById('r').innerText = data.answer;
    }
    </script>
    """

@app.route("/ask", methods=["POST"])
def ask():
    question = request.json.get("question", "")
    scores = cosine_similarity(vectorizer.transform([question]), doc_vectors)[0]
    best = scores.argmax()
    if scores[best] < 0.1:
        return jsonify({"answer": "Ee venue gurinchi information ledu. Stairs leda lift undachu, velle mundu venue office ki call chesi confirm cheyyandi."})
    return jsonify({"answer": docs[best]})

if __name__ == "__main__":
    app.run(debug=True, port=5000)