// ==========================================
// CONFIGURATION
// ==========================================

const API_URL = "https://coffre-fort-chloe.onrender.com/";

let jeton = null;


// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Retourne les en-têtes d'authentification.
function entetes(authentification = true) {

    const headers = {
        "Content-Type": "application/json"
    };

    if (authentification && jeton) {
        headers.Authorization = `Bearer ${jeton}`;
    }

    return headers;
}


// Effectue une requête vers Flask.
async function appelerAPI(chemin, methode = "GET", corps = null) {

    const options = {
        method: methode,
        headers: entetes()
    };

    if (corps !== null) {
        options.body = JSON.stringify(corps);
    }

    const reponse = await fetch(API_URL + chemin, options);

    let donnees = null;

    if (reponse.status !== 204) {
        donnees = await reponse.json();
    }

    if (!reponse.ok) {

        const message =
            donnees?.message || "Une erreur est survenue.";

        const attente = reponse.headers.get("Retry-After");

        if (attente && reponse.status === 429) {
            throw new Error(
                `${message} Réessayez dans ${attente} secondes.`
            );
        }

        throw new Error(message);
    }

    return donnees;
}


// Affiche une seule section du tableau de bord.
function afficherSection(id) {

    const sections = [
        "sectionSecrets",
        "sectionAjout",
        "sectionAssistant",
        "sectionQuota",
        "sectionJournal",
        "sectionAbus"
    ];

    for (const section of sections) {

        document.getElementById(section).hidden =
            section !== id;
    }

    document.getElementById("messageApplication").textContent = "";
}


// Crée un élément HTML contenant du texte.
function creerElement(balise, texte, classe = "") {

    const element = document.createElement(balise);

    element.textContent = texte;

    if (classe) {
        element.className = classe;
    }

    return element;
}


// ==========================================
// CONNEXION
// ==========================================

document.getElementById("formConnexion")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const matricule =
            document.getElementById("matricule").value.trim();

        const mdp =
            document.getElementById("motdepasse").value;

        const message =
            document.getElementById("messageConnexion");

        message.textContent = "Connexion en cours...";

        try {

            const reponse = await fetch(`${API_URL}/sessions`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    matricule: matricule,
                    mdp_maitre: mdp
                })
            });

            const donnees = await reponse.json();

            if (!reponse.ok) {
                message.textContent =
                    donnees.message || "Connexion refusée.";
                return;
            }

            jeton = donnees.jeton;

            document.getElementById("connexion").hidden = true;
            document.getElementById("application").hidden = false;

            document.getElementById("motdepasse").value = "";

            message.textContent = "";

            afficherSection("sectionSecrets");
            await chargerSecrets();

        } catch (erreur) {

            message.textContent =
                "Impossible de se connecter : " + erreur.message;
        }
    });


// ==========================================
// DÉCONNEXION
// ==========================================

document.getElementById("boutonDeconnexion")
    .addEventListener("click", function() {

        jeton = null;

        document.getElementById("application").hidden = true;
        document.getElementById("connexion").hidden = false;

        document.getElementById("formConnexion").reset();

        document.getElementById("listeSecrets").replaceChildren();

        document.getElementById("texteReponse").textContent = "";
        document.getElementById("reponseAssistant").hidden = true;

        document.getElementById("messageConnexion").textContent =
            "Vous êtes déconnecté.";
    });


// ==========================================
// LISTER LES SECRETS
// ==========================================

async function chargerSecrets() {

    const conteneur =
        document.getElementById("listeSecrets");

    conteneur.replaceChildren();

    try {

        const secrets = await appelerAPI("/secrets");

        if (secrets.length === 0) {

            conteneur.appendChild(
                creerElement(
                    "p",
                    "Vous n'avez pas encore de secret."
                )
            );

            return;
        }

        for (const secret of secrets) {

            const carte = document.createElement("div");
            carte.className = "carte-secret";

            const titre = creerElement(
                "p",
                secret.appercu
            );

            const actions = document.createElement("div");
            actions.className = "actions-secret";

            const boutonReveler = creerElement(
                "button",
                "Révéler"
            );

            boutonReveler.type = "button";

            boutonReveler.addEventListener("click", function() {
                revelerSecret(secret.id_secret, carte);
            });

            const boutonSupprimer = creerElement(
                "button",
                "Supprimer",
                "bouton-danger"
            );

            boutonSupprimer.type = "button";

            boutonSupprimer.addEventListener("click", function() {
                supprimerSecret(secret.id_secret);
            });

            actions.append(boutonReveler, boutonSupprimer);

            carte.append(titre, actions);

            conteneur.appendChild(carte);
        }

    } catch (erreur) {

        conteneur.appendChild(
            creerElement("p", erreur.message)
        );
    }
}


// Bouton Mes secrets.
document.getElementById("boutonSecrets")
    .addEventListener("click", async function() {

        afficherSection("sectionSecrets");

        await chargerSecrets();
    });


// ==========================================
// RÉVÉLER UN SECRET
// ==========================================

async function revelerSecret(id, carte) {

    if (!confirm("Voulez-vous révéler ce secret ?")) {
        return;
    }

    try {

        const donnees = await appelerAPI(
            `/secrets/${id}/valeur`
        );

        const ancienneValeur =
            carte.querySelector(".valeur-revelee");

        if (ancienneValeur) {
            ancienneValeur.remove();
        }

        const valeur = creerElement(
            "p",
            donnees.valeur,
            "valeur-revelee"
        );

        const boutonMasquer = creerElement(
            "button",
            "Masquer"
        );

        boutonMasquer.type = "button";

        boutonMasquer.addEventListener("click", function() {
            valeur.remove();
            boutonMasquer.remove();
        });

        carte.append(valeur, boutonMasquer);

    } catch (erreur) {

        alert(erreur.message);
    }
}


// ==========================================
// SUPPRIMER UN SECRET
// ==========================================

async function supprimerSecret(id) {

    if (!confirm("Supprimer définitivement ce secret ?")) {
        return;
    }

    try {

        await appelerAPI(
            `/secrets/${id}`,
            "DELETE"
        );

        await chargerSecrets();

    } catch (erreur) {

        alert(erreur.message);
    }
}


// ==========================================
// AJOUTER UN SECRET
// ==========================================

document.getElementById("boutonAjouterSecret")
    .addEventListener("click", function() {

        afficherSection("sectionAjout");
    });


// Afficher les champs selon le type de secret.
document.getElementById("genreSecret")
    .addEventListener("change", afficherChampsSecret);


function afficherChampsSecret() {

    const genre =
        document.getElementById("genreSecret").value;

    document.getElementById("champSite").hidden =
        genre !== "motdepasse";

    document.getElementById("champService").hidden =
        genre !== "cleapi";

    document.getElementById("champExpiration").hidden =
        genre !== "cleapi";
}


// Initialiser les champs.
afficherChampsSecret();


// Enregistrer un nouveau secret.
document.getElementById("formAjoutSecret")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const genre =
            document.getElementById("genreSecret").value;

        const libelle =
            document.getElementById("libelleSecret").value.trim();

        const valeur =
            document.getElementById("valeurSecret").value;

        const corps = {
            genre: genre,
            libelle: libelle,
            valeur: valeur
        };

        if (genre === "motdepasse") {

            corps.site =
                document.getElementById("siteSecret").value.trim();

        } else if (genre === "cleapi") {

            corps.service =
                document.getElementById("serviceSecret").value.trim();

            const expiration =
                document.getElementById("expirationSecret").value;

            if (expiration) {
                corps.dateExpiration = expiration;
            }
        }

        const message =
            document.getElementById("messageAjoutSecret");

        try {

            await appelerAPI(
                "/secrets",
                "POST",
                corps
            );

            message.textContent =
                "Secret ajouté avec succès !";

            document.getElementById("formAjoutSecret").reset();

            afficherChampsSecret();

            afficherSection("sectionSecrets");

            await chargerSecrets();

        } catch (erreur) {

            message.textContent = erreur.message;
        }
    });


// ==========================================
// ASSISTANT IA
// ==========================================

document.getElementById("boutonAssistant")
    .addEventListener("click", function() {

        afficherSection("sectionAssistant");
    });


document.getElementById("formAssistant")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const question =
            document.getElementById("questionAssistant").value.trim();

        const message =
            document.getElementById("messageAssistant");

        const bouton =
            document.getElementById("envoyerQuestion");

        message.textContent = "L'assistant réfléchit...";

        document.getElementById("reponseAssistant").hidden = true;

        bouton.disabled = true;

        try {

            const donnees = await appelerAPI(
                "/assistant",
                "POST",
                { question: question }
            );

            document.getElementById("texteReponse").textContent =
                donnees.reponse;

            document.getElementById("jetonsReponse").textContent =
                `Jetons : ${donnees.jetons.entree} en entrée, ` +
                `${donnees.jetons.sortie} en sortie. ` +
                `Quota restant : ${donnees.quota_restant}`;

            document.getElementById("reponseAssistant").hidden = false;

            message.textContent = "";

        } catch (erreur) {

            message.textContent = erreur.message;

        } finally {

            bouton.disabled = false;
        }
    });


// ==========================================
// QUOTA IA
// ==========================================

document.getElementById("boutonQuota")
    .addEventListener("click", async function() {

        afficherSection("sectionQuota");

        const conteneur =
            document.getElementById("contenuQuota");

        conteneur.replaceChildren();

        try {

            const quota = await appelerAPI(
                "/assistant/quota"
            );

            conteneur.append(
                creerElement("p", `Limite : ${quota.limite} jetons`),
                creerElement("p", `Utilisés : ${quota.utilise} jetons`),
                creerElement("p", `Restants : ${quota.restant} jetons`)
            );

            if (quota.reinitialisation) {

                const date = new Date(quota.reinitialisation);

                conteneur.appendChild(
                    creerElement(
                        "p",
                        `Réinitialisation : ${date.toLocaleString("fr-CA")}`
                    )
                );
            }

        } catch (erreur) {

            conteneur.appendChild(
                creerElement("p", erreur.message)
            );
        }
    });


// ==========================================
// JOURNAL D'AUDIT
// ==========================================

document.getElementById("boutonJournal")
    .addEventListener("click", async function() {

        afficherSection("sectionJournal");

        const conteneur =
            document.getElementById("contenuJournal");

        conteneur.replaceChildren();

        try {

            const donnees = await appelerAPI("/journal");

            const liste = document.createElement("ul");

            for (const entree of donnees.journal) {

                liste.appendChild(
                    creerElement("li", String(entree))
                );
            }

            conteneur.appendChild(liste);

        } catch (erreur) {

            conteneur.appendChild(
                creerElement("p", erreur.message)
            );
        }
    });


// ==========================================
// ABUS DÉTECTÉS
// ==========================================

document.getElementById("boutonAbus")
    .addEventListener("click", function() {

        afficherSection("sectionAbus");

        chargerAbus();
    });


document.getElementById("actualiserAbus")
    .addEventListener("click", chargerAbus);


async function chargerAbus() {

    const conteneur =
        document.getElementById("contenuAbus");

    conteneur.replaceChildren();

    const type =
        document.getElementById("filtreAbus").value;

    const chemin = type
        ? `/abus?type=${encodeURIComponent(type)}`
        : "/abus";

    try {

        const abus = await appelerAPI(chemin);

        if (abus.length === 0) {

            conteneur.appendChild(
                creerElement("p", "Aucun abus détecté.")
            );

            return;
        }

        const liste = document.createElement("ul");

        for (const entree of abus) {

            const texte =
                `${entree.matricule} | ${entree.type} | ` +
                `${entree.nombre} occurrence(s) | ${entree.dernier}`;

            liste.appendChild(
                creerElement("li", texte)
            );
        }

        conteneur.appendChild(liste);

    } catch (erreur) {

        conteneur.appendChild(
            creerElement("p", erreur.message)
        );
    }
}
