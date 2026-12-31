
// CampusAccess application
// ADMIN MODE

let adminMode = false;

function toggleAdmin() {

    adminMode = !adminMode;

    const status = document.getElementById("adminStatus");

    if (status) {
        status.textContent = adminMode
            ? "Admin Mode: ON"
            : "Admin Mode: OFF";
    }

    alert(adminMode
        ? "Admin mode activated!"
        : "Admin mode deactivated!"
    );
}

function openFeature(feature) {
    const sections = {
        map: "campus-map",
        routes: "campus-map",
        lift: "campus-map",
        report: "campus-map"
    };

    const section = document.getElementById(sections[feature]);

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}

// Create campus map

const map = L.map('map').setView([17.3850, 78.4869], 16);

// Route layer
let routeLayer = L.layerGroup().addTo(map);

// Normal map
const normalMap = L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
    }
);

// Satellite map
const satelliteMap = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri'
    }
);

// Start with normal map
normalMap.addTo(map);

// Map layer switcher
L.control.layers(
    {
        "Normal Map": normalMap,
        "Satellite Map": satelliteMap
    }
).addTo(map);

// Load previously saved locations
let campusLocations = [];
let mapMarkers = [];
try {
    campusLocations = JSON.parse(
        localStorage.getItem('campusLocations') || '[]'
    );

    if (!Array.isArray(campusLocations)) {
        campusLocations = [];
    }
} catch (error) {
    campusLocations = [];
}

// Safely display text in map popups
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[character];
    });
}
function addMarker(location) {

    const status = location.accessibility || "Unknown";

    const colors = {
        "Accessible": "green",
        "Not Accessible": "red",
        "Partially Accessible": "orange",
        "Unknown": "blue"
    };

    const color = colors[status] || "blue";

    const marker = L.circleMarker(
        [location.latitude, location.longitude],
        {
            radius: 9,
            color: color,
            fillColor: color,
            fillOpacity: 0.8,
            weight: 2
        }
    );

    marker.bindPopup(
        "<b>" + escapeHTML(location.name) + "</b><br>" +
        "Type: " + escapeHTML(location.type) + "<br>" +
        "Accessibility: " + escapeHTML(status)
    );

    mapMarkers.push({
        marker: marker,
        location: location
    });

    marker.addTo(map);
}
// Display a saved location on the map


// Show saved locations when the page opens
campusLocations.forEach(addMarker);

// Save locations when the map is clicked

map.on('click', function(event) {
if (!adminMode) {
    alert("Only administrators can add campus locations.");
    return;
}
    const type = document.getElementById('locationType').value;

    const name = prompt("Enter the name of this " + type + ":");

    if (!name || !name.trim()) {
        return;
    }

    // Create location
    const status = document.getElementById('accessibilityStatus').value;


const location = {

    name: name.trim(),
    type: type,
    accessibility: status,
    latitude: event.latlng.lat,
    longitude: event.latlng.lng,

    wheelchair: document.getElementById("wheelchair").checked,
    visualSupport: document.getElementById("visualSupport").checked,
    elderly: document.getElementById("elderly").checked,
    mobilitySupport: document.getElementById("mobilitySupport").checked,
    hasStairs: document.getElementById("hasStairs").checked,
    hasRamp: document.getElementById("hasRamp").checked

};

    try {

        campusLocations.push(location);

        localStorage.setItem(
            'campusLocations',
            JSON.stringify(campusLocations)
        );

        addMarker(location);

        displayLocations();

        alert(type + " added successfully!");

    } catch (error) {

        console.error(error);

        alert("Unable to save location!");

    }

});

function displayLocations() {

    const list = document.getElementById("savedLocations");

    const filter = document.getElementById("filterAccessibility");

    if (!list || !filter) return;

    list.innerHTML = "";

    // Get selected filter FIRST
    const selectedFilter = filter.value;

    // Filter map markers
    mapMarkers.forEach(function(item) {

        const status = item.location.accessibility || "Unknown";

        if (selectedFilter === "All" || status === selectedFilter) {

            item.marker.addTo(map);

        } else {

            map.removeLayer(item.marker);

        }

    });

    // Filter saved location list
    campusLocations.forEach(function(location, index) {

        const status = location.accessibility || "Unknown";

        if (selectedFilter !== "All" && status !== selectedFilter) {
            return;
        }

        const item = document.createElement("li");

        const name = document.createElement("span");

        name.textContent =
            location.type + " - " +
            location.name + " | " + status;

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {

            if (confirm("Delete " + location.name + "?")) {

                campusLocations.splice(index, 1);

                localStorage.setItem(
                    "campusLocations",
                    JSON.stringify(campusLocations)
                );

                mapMarkers = [];

                campusLocations.forEach(addMarker);

                displayLocations();

            }

        };

        item.appendChild(name);
        item.appendChild(deleteButton);

        list.appendChild(item);

    });

}
function loadRouteLocations() {

    const start = document.getElementById("startLocation");
    const end = document.getElementById("endLocation");

    if (!start || !end) return;

    start.innerHTML = '<option value="">Select Starting Point</option>';

    end.innerHTML = '<option value="">Select Destination</option>';

    campusLocations.forEach(function(location, index) {

        const option1 = document.createElement("option");

        option1.value = index;
        option1.textContent = location.name;

        const option2 = option1.cloneNode(true);

        start.appendChild(option1);
        end.appendChild(option2);

    });

}

function findRoute() {

    const startIndex = document.getElementById("startLocation").value;

    const endIndex = document.getElementById("endLocation").value;

    const preference = document.getElementById("routePreference").value;

    const result = document.getElementById("routeResult");

    if (startIndex === "" || endIndex === "") {

        result.textContent = "Please select both locations.";

        return;

    }

    if (startIndex === endIndex) {

        result.textContent = "Choose different locations.";

        return;

    }

    const start = campusLocations[Number(startIndex)];

    const end = campusLocations[Number(endIndex)];

    const route = calculateCampusRoute(
        start.name,
        end.name,
        preference
    );

    if (!route) {

        result.textContent =
            "No connected route found. Check your campus pathways.";

        return;

    }

    result.innerHTML = `
        <h3>Calculated Route</h3>

        <p>Starting Point: ${escapeHTML(start.name)}</p>

        <p>Destination: ${escapeHTML(end.name)}</p>

        <p>Route: ${route.locations.map(escapeHTML).join(" → ")}</p>

        <p>Total Distance: ${route.totalDistance} metres</p>
    `;

    // Remove previous route
routeLayer.clearLayers();

// Get coordinates
const coordinates = route.locations.map(function(name) {

    const location = campusLocations.find(function(item) {
        return item.name === name;
    });

    return [
        Number(location.latitude),
        Number(location.longitude)
    ];

});

// Draw visible route
let routeColor = "#0066ff";

if (preference === "accessible") {
    routeColor = "#16a34a";
}

else if (preference === "balanced") {
    routeColor = "#9333ea";
}

const routeLine = L.polyline(coordinates, {
    color: routeColor,
    weight: 8,
    opacity: 1,
    lineCap: "round"
});

routeLine.addTo(routeLayer);

// Zoom to route
map.fitBounds(routeLine.getBounds(), {
    padding: [60, 60]
});

console.log("Route coordinates:", coordinates);

}
loadRouteLocations();

// Store campus pathways
let campusPathways = [];

try {
    campusPathways = JSON.parse(
        localStorage.getItem("campusPathways") || "[]"
    );

    if (!Array.isArray(campusPathways)) {
        campusPathways = [];
    }
} catch (error) {
    campusPathways = [];
}

// Load locations into pathway dropdowns
function loadPathwayLocations() {

    const start = document.getElementById("pathStart");
    const end = document.getElementById("pathEnd");

    if (!start || !end) return;

    start.innerHTML = '<option value="">Select Location</option>';
    end.innerHTML = '<option value="">Select Location</option>';

    campusLocations.forEach(function(location, index) {

        const option1 = document.createElement("option");

        option1.value = index;
        option1.textContent = location.name;

        const option2 = option1.cloneNode(true);

        start.appendChild(option1);
        end.appendChild(option2);

    });

}

// Add a new pathway
function addPathway() {
    if (!adminMode) {
    alert("Only administrators can add pathways.");
    return;
}

    const startIndex = document.getElementById("pathStart").value;
    const endIndex = document.getElementById("pathEnd").value;

    const type = document.getElementById("pathType").value;

    const distance = Number(
        document.getElementById("pathDistance").value
    );

    const accessibility =
        document.getElementById("pathAccessibility").value;

    if (startIndex === "" || endIndex === "") {
        alert("Please select both locations.");
        return;
    }

    if (startIndex === endIndex) {
        alert("Select two different locations.");
        return;
    }

    if (!Number.isFinite(distance) || distance <= 0) {
        alert("Enter a valid distance greater than zero.");
        return;
    }

    const start = campusLocations[Number(startIndex)];
    const end = campusLocations[Number(endIndex)];

    const pathway = {

        from: start.name,
        to: end.name,
        type: type,
        distance: distance,
        accessibility: accessibility

    };

    campusPathways.push(pathway);

    localStorage.setItem(
        "campusPathways",
        JSON.stringify(campusPathways)
    );

    displayPathways();

    alert("Pathway saved successfully!");

}

// Display saved pathways
function displayPathways() {

    const list = document.getElementById("pathwayList");

    if (!list) return;

    list.innerHTML = "";

    campusPathways.forEach(function(pathway, index) {

        const item = document.createElement("li");

        item.textContent =
    pathway.from + " → " +
    pathway.to +
    " | " + pathway.type +
    " | " + pathway.distance + " metres" +
    " | " + pathway.accessibility;

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {

            if (confirm("Delete this connection?")) {

                campusPathways.splice(index, 1);

                localStorage.setItem(
                    "campusPathways",
                    JSON.stringify(campusPathways)
                );

                displayPathways();

            }

        };

        item.appendChild(deleteButton);

        list.appendChild(item);

    });

}

// Initialize pathway section
loadPathwayLocations();
displayPathways();
function calculateCampusRoute(startName, endName, preference) {

    const graph = {};

    // Create connections
    campusPathways.forEach(function(pathway) {

        if (!pathway.distance || pathway.distance <= 0) {
            return;
        }

        const from = pathway.from;
        const to = pathway.to;

        if (!graph[from]) graph[from] = [];
        if (!graph[to]) graph[to] = [];

        let cost = Number(pathway.distance);

        const status = pathway.accessibility || "Unknown";

        if (preference === "accessible") {

            if (status === "Not Accessible") return;

            if (pathway.type === "Stairs") cost += 10000;

            if (status === "Partially Accessible") cost += 500;

            if (status === "Unknown") cost += 1000;

        }

        else if (preference === "balanced") {

            if (status === "Not Accessible") cost += 10000;

            if (pathway.type === "Stairs") cost += 300;

            if (status === "Partially Accessible") cost += 100;

            if (status === "Unknown") cost += 200;

        }

        graph[from].push({
            destination: to,
            cost: cost,
            distance: Number(pathway.distance)
        });

        graph[to].push({
            destination: from,
            cost: cost,
            distance: Number(pathway.distance)
        });

    });

    // Dijkstra algorithm
    const distances = {};
    const previous = {};
    const unvisited = new Set();

    campusLocations.forEach(function(location) {

        distances[location.name] = Infinity;

        unvisited.add(location.name);

    });

    if (!(startName in distances) || !(endName in distances)) {
        return null;
    }

    distances[startName] = 0;

    while (unvisited.size > 0) {

        let current = null;

        unvisited.forEach(function(node) {

            if (
                current === null ||
                distances[node] < distances[current]
            ) {
                current = node;
            }

        });

        if (current === null || distances[current] === Infinity) {
            break;
        }

        if (current === endName) {
            break;
        }

        unvisited.delete(current);

        (graph[current] || []).forEach(function(edge) {

            if (!unvisited.has(edge.destination)) return;

            const newDistance = distances[current] + edge.cost;

            if (newDistance < distances[edge.destination]) {

                distances[edge.destination] = newDistance;

                previous[edge.destination] = {
                    node: current,
                    distance: edge.distance
                };

            }

        });

    }

    if (distances[endName] === Infinity) {
        return null;
    }

    // Reconstruct route
    const route = [endName];

    let current = endName;

    while (current !== startName) {

        if (!previous[current]) return null;

        current = previous[current].node;

        route.unshift(current);

    }

    return {
        locations: route,
        totalDistance: route.slice(1).reduce(function(total, name, index) {

            return total + previous[name].distance;

        }, 0)
    };

}
let userMarker = null;

function locateUser() {

    if (!navigator.geolocation) {
        alert("Your browser does not support location services.");
        return;
    }

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            if (userMarker) {
                map.removeLayer(userMarker);
            }

            userMarker = L.marker([
                latitude,
                longitude
            ]).addTo(map);

            userMarker.bindPopup("You are here!").openPopup();

            map.setView(
    [latitude, longitude],
    18
);

setTimeout(function() {
    map.invalidateSize();
}, 300);

        },

        function(error) {

            alert("Unable to get your location. Please enable location permission.");

        }

    );

}


function startVoice() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Please use Google Chrome for voice navigation.");
        return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    alert("Speak your destination now.");

    recognition.onresult = function(event) {

        const voiceText =
            event.results[0][0].transcript.toLowerCase().trim();

        const destination = campusLocations.find(function(location) {
            return voiceText.includes(location.name.toLowerCase());
        });

        if (!destination) {
            alert("Destination not found: " + voiceText);
            return;
        }

        const endSelect =
            document.getElementById("endLocation");

        const startSelect =
            document.getElementById("startLocation");

        const index = campusLocations.indexOf(destination);

        endSelect.value = String(index);

        if (startSelect.value !== "") {
            findRoute();
        } else {
            alert("Destination selected: " + destination.name +
                  ". Please select your starting point.");
        }
    };

    recognition.onerror = function(event) {
        alert("Voice error: " + event.error);
    };

    recognition.start();
}

<button onclick="startVoice()">🎤 Speak to Navigate</button>

let reportedIssues = JSON.parse(
    localStorage.getItem("campusIssues") || "[]"
);

function submitIssue() {

    const type = document.getElementById("issueType").value;

    const description =
        document.getElementById("issueDescription").value.trim();

    if (!description) {
        alert("Please describe the issue.");
        return;
    }

    reportedIssues.push({
        type: type,
        description: description,
        date: new Date().toLocaleString(),
        status: "Pending"
    });

    localStorage.setItem(
        "campusIssues",
        JSON.stringify(reportedIssues)
    );

    document.getElementById("issueDescription").value = "";

    displayIssues();

    alert("Issue reported successfully!");
}

function displayIssues() {

    const list = document.getElementById("issueList");

    if (!list) return;

    list.innerHTML = "";

    reportedIssues.forEach(function(issue) {

        const item = document.createElement("li");

        item.textContent =
            issue.type + " - " +
            issue.description + " | " +
            issue.status;

        list.appendChild(item);

    });

}

displayIssues();
