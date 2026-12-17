// Petit moteur Markdown pour les fiches : paragraphes, listes, tableaux, gras, italique, liens.
// Un lien [texte](fiche:id) ouvre une autre fiche du manuel ; ![Légende](schema:id) affiche assets/schemas/id.svg.
(function () {
  function echapper(t) {
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function enLigne(t) {
    t = echapper(t);
    t = t.replace(/\[([^\]]+)\]\(fiche:([a-z0-9-]+)\)/g,
      '<a class="fl" href="#/fiche/$2" data-fiche="$2">$1</a>');
    t = t.replace(/\[([^\]]+)\]\(dico:([a-z0-9-]+)\)/g,
      '<a class="fl dico" href="#/dico/$2">$1</a>');
    t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>');
    t = t.replace(/ ([:;?!»])/g, "\u202f$1").replace(/« /g, "«\u202f");
    t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, "$1<em>$2</em>");
    return t;
  }

  function tableau(lignes) {
    const cellules = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const tete = cellules(lignes[0]);
    const corps = lignes.slice(2).map(cellules);
    let h = '<div class="tableau"><table><thead><tr>';
    h += tete.map((c) => "<th>" + enLigne(c) + "</th>").join("");
    h += "</tr></thead><tbody>";
    for (const r of corps) h += "<tr>" + r.map((c) => "<td>" + enLigne(c) + "</td>").join("") + "</tr>";
    return h + "</tbody></table></div>";
  }

  function md(source) {
    if (!source) return "";
    const lignes = source.replace(/\r/g, "").split("\n");
    let html = "";
    let i = 0;
    while (i < lignes.length) {
      const l = lignes[i];
      if (!l.trim()) { i++; continue; }
      if (/^\s*\|/.test(l)) {
        const bloc = [];
        while (i < lignes.length && /^\s*\|/.test(lignes[i])) bloc.push(lignes[i++]);
        html += tableau(bloc);
        continue;
      }
      if (/^>\s?/.test(l)) {
        const bloc = [];
        while (i < lignes.length && /^>\s?/.test(lignes[i])) bloc.push(lignes[i++].replace(/^>\s?/, ""));
        const auteur = bloc.length > 1 && /^[—–-]\s/.test(bloc[bloc.length - 1]) ? bloc.pop().replace(/^[—–-]\s/, "") : "";
        html += '<blockquote class="citation"><p>' + enLigne(bloc.join(" ")) + "</p>" + (auteur ? "<cite>" + enLigne(auteur) + "</cite>" : "") + "</blockquote>";
        continue;
      }
      const sch = l.match(/^!\[([^\]]*)\]\(schema:([a-z0-9-]+)\)\s*$/);
      if (sch) {
        // Schéma dessiné : assets/schemas/<id>.svg, avec sa légende.
        html += '<figure class="schema"><img src="assets/schemas/' + sch[2] + '.svg" alt="' + echapper(sch[1]).replace(/"/g, "&quot;") +
          '" loading="lazy">' + (sch[1] ? "<figcaption>" + enLigne(sch[1]) + "</figcaption>" : "") + "</figure>";
        i++;
        continue;
      }
      if (/^###\s+/.test(l)) { html += "<h3>" + enLigne(l.replace(/^###\s+/, "")) + "</h3>"; i++; continue; }
      if (/^\s*[-*]\s+/.test(l)) {
        html += "<ul>";
        while (i < lignes.length && /^\s*[-*]\s+/.test(lignes[i])) {
          html += "<li>" + enLigne(lignes[i].replace(/^\s*[-*]\s+/, "")) + "</li>";
          i++;
        }
        html += "</ul>";
        continue;
      }
      if (/^\s*\d+\.\s+/.test(l)) {
        html += "<ol>";
        while (i < lignes.length && /^\s*\d+\.\s+/.test(lignes[i])) {
          html += "<li>" + enLigne(lignes[i].replace(/^\s*\d+\.\s+/, "")) + "</li>";
          i++;
        }
        html += "</ol>";
        continue;
      }
      const para = [];
      while (i < lignes.length && lignes[i].trim() && !/^\s*(\||[-*]\s|\d+\.\s|###|>|!\[)/.test(lignes[i])) para.push(lignes[i++]);
      html += "<p>" + enLigne(para.join(" ")) + "</p>";
    }
    return html;
  }

  window.md = md;
  window.mdEnLigne = enLigne;
  window.echapper = echapper;
})();
