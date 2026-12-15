// ==========================================
// CONFIGURATION
// ==========================================

const API_URL = "https://coffre-fort-chloe.onrender.com/";


// ==========================================
// ÉLÉMENTS HTML
// ==========================================

const formulaire = document.getElementById("formInscription");

const message = document.getElementById("messageInscription");

const bouton = document.getElementById("boutonCreerCompte");


// ==========================================
// CRÉATION DU COMPTE
// ==========================================

formulaire.addEventListener("submit", async function(event) {

    event.preventDefault();

    const nom = document.getElementById("nom").value.trim();

    const matricule = document.getElementById("matricule").value.trim();

    const role = document.getElementById("role").value;

    const mdp = document.getElementById("mdp").value;

    const confirmation = document.getElementById("confirmation").value;


    // Vérifier le matricule.
    if (!/^[0-9]{7}$/.test(matricule)) {

        message.textContent =
            "Le matricule doit contenir exactement 7 chiffres.";

        return;
    }


    // Vérifier la confirmation du mot de passe.
    if (mdp !== confirmation) {

        message.textContent =
            "Les mots de passe ne correspondent pas.";

        return;
    }


    // Vérifier les exigences du mot de passe.
    const mdpValide =
        mdp.length >= 12 &&
        /[A-Z]/.test(mdp) &&
        /[a-z]/.test(mdp) &&
        /[0-9]/.test(mdp) &&
        !/\s/.test(mdp);

    if (!mdpValide) {

        message.textContent =
            "Le mot de passe doit contenir au moins 12 caractères, " +
            "une majuscule, une minuscule, un chiffre et aucun espace.";

        return;
    }


    // Vérifier le rôle.
    if (!["consultant", "responsable"].includes(role)) {

        message.textContent = "Rôle invalide.";

        return;
    }


    message.textContent = "Création du compte en cours...";

    bouton.disabled = true;


    try {

        const reponse = await fetch(`${API_URL}/comptes`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                nom: nom,
                matricule: matricule,
                role: role,
                mdp_maitre: mdp
            })
        });


        const donnees = await reponse.json();


        // Afficher une erreur si la création échoue.
        if (!reponse.ok) {

            message.textContent =
                donnees.message || "Impossible de créer le compte.";

            return;
        }


        // Le compte a été créé.
        message.textContent =
            "Compte créé avec succès ! Redirection vers la connexion...";

        formulaire.reset();


        // Retourner à la page de connexion.
        window.location.href = "index.html";


    } catch (erreur) {

        message.textContent =
            "Impossible de contacter le serveur Flask.";

    } finally {

        bouton.disabled = false;
    }

});
