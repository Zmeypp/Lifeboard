import type { Language } from "./language";

// French is the source language. Keep data identifiers and user-entered content unchanged.
const dictionary: Record<string, readonly [string, string]> = {
    "Calendrier": ["Calendar", "Calendário"],
    "Électricité": ["Electricity", "Eletricidade"],
    "Historique et favoris": ["History and favorites", "Histórico e favoritos"],
    "Sélection actuelle": ["Current selection", "Seleção atual"],
    "Modifier la recette": ["Edit recipe", "Editar receita"],
    "Modifier avec l’IA": ["Edit with AI", "Editar com IA"],
    "Modification en cours…": ["Editing…", "Editando…"],
    "Ajouter aux envies": ["Add to cravings", "Adicionar às vontades"],
    "★ Noter / ajouter aux favoris": ["★ Rate / favorite", "★ Avaliar / favoritar"],
    "Accueil": [
        "Home",
        "Início"
    ],
    "Cuisine": [
        "Meals",
        "Refeições"
    ],
    "Courses": [
        "Shopping",
        "Compras"
    ],
    "Maison": [
        "Home care",
        "Casa"
    ],
    "Météo": [
        "Weather",
        "Clima"
    ],
    "Alimentation": [
        "Food preferences",
        "Alimentação"
    ],
    "Paramètres": [
        "Settings",
        "Configurações"
    ],
    "TON QUOTIDIEN": [
        "YOUR DAILY LIFE",
        "SEU DIA A DIA"
    ],
    "TON ESPACE PERSONNEL": [
        "YOUR PERSONAL SPACE",
        "SEU ESPAÇO PESSOAL"
    ],
    "Un quotidien à ton rythme.": [
        "Everyday life at your pace.",
        "Seu dia a dia, no seu ritmo."
    ],
    "Les repas, les courses et la maison. Tout au même endroit.": [
        "Meals, shopping and home. All in one place.",
        "Refeições, compras e casa. Tudo em um só lugar."
    ],
    "Choisir un repas": [
        "Choose a meal",
        "Escolher uma refeição"
    ],
    "Tout voir": [
        "See all",
        "Ver tudo"
    ],
    "Ouvrir ma recette": [
        "Open my recipe",
        "Abrir minha receita"
    ],
    "Prépare ta prochaine sélection de recettes.": [
        "Prepare your next recipe selection.",
        "Prepare sua próxima seleção de receitas."
    ],
    "Trouver des idées": [
        "Find ideas",
        "Encontrar ideias"
    ],
    "Gérer": [
        "Manage",
        "Gerenciar"
    ],
    "Tout est à jour !": [
        "You're all caught up!",
        "Tudo em dia!"
    ],
    "Routine quotidienne": [
        "Daily routine",
        "Rotina diária"
    ],
    "Prévisions": [
        "Forecast",
        "Previsão"
    ],
    "À TABLE": [
        "TIME TO EAT",
        "HORA DE COMER"
    ],
    "Ma cuisine": [
        "My kitchen",
        "Minha cozinha"
    ],
    "Choisis ce qui te fait envie, quand tu veux.": [
        "Choose what you feel like eating, whenever you want.",
        "Escolha o que está com vontade de comer, quando quiser."
    ],
    "Nouvelle sélection": [
        "New selection",
        "Nova seleção"
    ],
    "Création des recettes et des images…": [
        "Creating recipes and images…",
        "Criando receitas e imagens…"
    ],
    "Préférences alimentaires": [
        "Food preferences",
        "Preferências alimentares"
    ],
    "Surprends-moi !": [
        "Surprise me!",
        "Me surpreenda!"
    ],
    "Aucune recette disponible. Lance une nouvelle sélection pour commencer.": [
        "No recipes available. Start a new selection to begin.",
        "Nenhuma receita disponível. Comece uma nova seleção."
    ],
    "LISTE INTELLIGENTE": [
        "SMART LIST",
        "LISTA INTELIGENTE"
    ],
    "Mes courses": [
        "My shopping list",
        "Minhas compras"
    ],
    "Liste sur téléphone · QR": [
        "List on phone · QR",
        "Lista no celular · QR"
    ],
    "Ajoute ce dont tu as besoin.": [
        "Add what you need.",
        "Adicione o que você precisa."
    ],
    "Scanner ma liste": [
        "Scan my list",
        "Escanear minha lista"
    ],
    "La liste est trop longue pour un QR code unique.": [
        "The list is too long for a single QR code.",
        "A lista é longa demais para um único código QR."
    ],
    "ENTRETIEN & ROUTINES": [
        "HOME CARE & ROUTINES",
        "CUIDADOS E ROTINAS"
    ],
    "Ma maison": [
        "My home",
        "Minha casa"
    ],
    "Un suivi simple de ton appartement et de tes chats.": [
        "An easy way to look after your home and cats.",
        "Cuide da sua casa e dos seus gatos com facilidade."
    ],
    "Ajouter": [
        "Add",
        "Adicionar"
    ],
    "Tout est fait !": [
        "All done!",
        "Tudo feito!"
    ],
    "CONFIGURATION": [
        "CONFIGURATION",
        "CONFIGURAÇÃO"
    ],
    "Personnalise LifeBoard et gère ses mises à jour.": [
        "Personalize LifeBoard and manage its updates.",
        "Personalize o LifeBoard e gerencie suas atualizações."
    ],
    "Ingrédients": [
        "Ingredients",
        "Ingredientes"
    ],
    "Placard": [
        "Pantry",
        "Despensa"
    ],
    "Préparation": [
        "Preparation",
        "Preparo"
    ],
    "Garder pour mon prochain repas": [
        "Save for my next meal",
        "Guardar para minha próxima refeição"
    ],
    "Nettoyer la litière": [
        "Clean the litter box",
        "Limpar a caixa de areia"
    ],
    "Renouveler l’eau des chats": [
        "Refill the cats' water",
        "Trocar a água dos gatos"
    ],
    "Passer l’aspirateur": [
        "Vacuum",
        "Passar o aspirador"
    ],
    "Faire une lessive": [
        "Do the laundry",
        "Lavar a roupa"
    ],
    "Nettoyer la salle de bain": [
        "Clean the bathroom",
        "Limpar o banheiro"
    ],
    "Changer les draps": [
        "Change the sheets",
        "Trocar os lençóis"
    ],
    "Fruits et légumes": [
        "Fruit and vegetables",
        "Frutas e legumes"
    ],
    "Viandes": [
        "Meat",
        "Carnes"
    ],
    "Produits frais": [
        "Fresh food",
        "Produtos frescos"
    ],
    "Épicerie": [
        "Groceries",
        "Mercearia"
    ],
    "Surgelés": [
        "Frozen food",
        "Congelados"
    ],
    "Assaisonnements": [
        "Seasonings",
        "Temperos"
    ],
    "Remplacer la sélection actuelle et sa liste de courses ? Les courses ajoutées à la main seront conservées.": [
        "Replace the current selection and its shopping list? Manually added items will be kept.",
        "Substituir a seleção atual e sua lista de compras? Os itens adicionados manualmente serão mantidos."
    ],
    "Génération impossible": [
        "Unable to generate",
        "Não foi possível gerar"
    ],
    "Terminer": [
        "Complete",
        "Concluir"
    ],
    "Réactiver": [
        "Reactivate",
        "Reativar"
    ],
    "À faire": [
        "To do",
        "A fazer"
    ],
    "Cuisiné": [
        "Cooked",
        "Preparado"
    ],
    "Recettes disponibles": [
        "Available recipes",
        "Receitas disponíveis"
    ],
    "Courses à acheter": [
        "Items to buy",
        "Itens para comprar"
    ],
    "Tâches à faire": [
        "Tasks to do",
        "Tarefas pendentes"
    ],
    "Choisir une ville": [
        "Choose a city",
        "Escolher uma cidade"
    ],
    "Qu’est-ce qu’on mange ?": [
        "What's for dinner?",
        "O que vamos comer?"
    ],
    "Aucun planning imposé": [
        "No fixed schedule",
        "Sem planejamento obrigatório"
    ],
    "À faire chez toi": [
        "Around the house",
        "Tarefas de casa"
    ],
    "Les tâches reviennent automatiquement": [
        "Tasks repeat automatically",
        "As tarefas se repetem automaticamente"
    ],
    "Mes chats": [
        "My cats",
        "Meus gatos"
    ],
    "Leurs petites habitudes": [
        "Their daily habits",
        "Seus pequenos hábitos"
    ],
    "Météo aujourd’hui": [
        "Today's weather",
        "Clima de hoje"
    ],
    "Aucune ville sélectionnée": [
        "No city selected",
        "Nenhuma cidade selecionada"
    ],
    "Renseigne ta ville ou ton village dans les paramètres.": [
        "Enter your city or town in settings.",
        "Informe sua cidade ou vila nas configurações."
    ],
    "Météo indisponible pour le moment.": [
        "Weather is currently unavailable.",
        "Clima indisponível no momento."
    ],
    "Chargement…": [
        "Loading…",
        "Carregando…"
    ],
    "Masquer les plats cuisinés": [
        "Hide cooked meals",
        "Ocultar refeições preparadas"
    ],
    "Voir aussi les plats cuisinés": [
        "Show cooked meals too",
        "Mostrar refeições já preparadas"
    ],
    "Ex. croquettes, papier toilette…": [
        "E.g. cat food, toilet paper…",
        "Ex.: ração, papel higiênico…"
    ],
    "Ajouter aux courses": [
        "Add to shopping list",
        "Adicionar à lista de compras"
    ],
    "Mes ajouts": [
        "My additions",
        "Meus itens"
    ],
    "Maison, chats et envies": [
        "Home, cats and cravings",
        "Casa, gatos e vontades"
    ],
    "Sélection de recettes": [
        "Recipe selection",
        "Seleção de receitas"
    ],
    "Liste des courses": [
        "Shopping list",
        "Lista de compras"
    ],
    "Nouvelle tâche…": [
        "New task…",
        "Nova tarefa…"
    ],
    "Une seule fois": [
        "Once",
        "Uma vez"
    ],
    "Terminé": [
        "Done",
        "Concluído"
    ],
    "L’historique de tes dernières actions": [
        "Your recent activity",
        "Histórico das suas últimas ações"
    ],
    "Remettre dans mes choix": [
        "Put back in my choices",
        "Voltar para minhas opções"
    ],
    "Marquer comme cuisiné": [
        "Mark as cooked",
        "Marcar como preparado"
    ],
    "Préférences": [
        "Preferences",
        "Preferências"
    ],
    "Prénom": [
        "First name",
        "Nome"
    ],
    "Raspberry Pi · Système": [
        "Raspberry Pi · System",
        "Raspberry Pi · Sistema"
    ],
    "Mises à jour LifeBoard": [
        "LifeBoard updates",
        "Atualizações do LifeBoard"
    ],
    "Récupération GitHub, compilation et redémarrage automatique du Raspberry Pi.": [
        "Download from GitHub, build and automatically restart Raspberry Pi.",
        "Baixar do GitHub, compilar e reiniciar automaticamente o Raspberry Pi."
    ],
    "Vérification en arrière-plan…": [
        "Checking in the background…",
        "Verificando em segundo plano…"
    ],
    "Redémarrage terminé. LifeBoard est de nouveau disponible.": [
        "Restart complete. LifeBoard is available again.",
        "Reinicialização concluída. LifeBoard está disponível novamente."
    ],
    "Vérifier": [
        "Check",
        "Verificar"
    ],
    "LifeBoard reviendra automatiquement après le démarrage du Raspberry Pi.": [
        "LifeBoard will return automatically after Raspberry Pi starts.",
        "LifeBoard voltará automaticamente após a inicialização do Raspberry Pi."
    ],
    "Avancement estimé par étape": [
        "Estimated progress by stage",
        "Progresso estimado por etapa"
    ],
    "L’étape en cours peut prendre plusieurs minutes.": [
        "The current stage may take several minutes.",
        "A etapa atual pode levar vários minutos."
    ],
    "Fermer": [
        "Close",
        "Fechar"
    ],
    "Confirmer": [
        "Confirm",
        "Confirmar"
    ],
    "Vérification impossible": [
        "Unable to check",
        "Não foi possível verificar"
    ],
    "Serveur indisponible": [
        "Server unavailable",
        "Servidor indisponível"
    ],
    "Connexion interrompue, attente du retour de LifeBoard…": [
        "Connection interrupted, waiting for LifeBoard to return…",
        "Conexão interrompida, aguardando o retorno do LifeBoard…"
    ],
    "Préparation du redémarrage…": [
        "Preparing restart…",
        "Preparando reinicialização…"
    ],
    "Préparation de la mise à jour…": [
        "Preparing update…",
        "Preparando atualização…"
    ],
    "Impossible de lancer la mise à jour": [
        "Unable to start the update",
        "Não foi possível iniciar a atualização"
    ],
    "Vérification GitHub indisponible": [
        "GitHub check unavailable",
        "Verificação do GitHub indisponível"
    ],
    "LifeBoard est à jour": [
        "LifeBoard is up to date",
        "LifeBoard está atualizado"
    ],
    "Vérification…": [
        "Checking…",
        "Verificando…"
    ],
    "Statut indisponible": [
        "Status unavailable",
        "Status indisponível"
    ],
    "Mise à jour de l’OS en cours. Le redémarrage LifeBoard est bloqué jusqu’à la fin de l’installation.": [
        "OS update in progress. LifeBoard restart is blocked until installation ends.",
        "Atualização do sistema em andamento. A reinicialização do LifeBoard está bloqueada até o fim da instalação."
    ],
    "Vérification de la disponibilité du système…": [
        "Checking system availability…",
        "Verificando disponibilidade do sistema…"
    ],
    "Une opération système est en cours. Le redémarrage est bloqué.": [
        "A system operation is in progress. Restart is blocked.",
        "Uma operação do sistema está em andamento. A reinicialização está bloqueada."
    ],
    "Mettre à jour et redémarrer": [
        "Update and restart",
        "Atualizar e reiniciar"
    ],
    "Redémarrer": [
        "Restart",
        "Reiniciar"
    ],
    "Mise à jour système": [
        "System update",
        "Atualização do sistema"
    ],
    "Redémarrage en cours": [
        "Restarting",
        "Reiniciando"
    ],
    "Mise à jour en cours": [
        "Updating",
        "Atualizando"
    ],
    "Redémarrer le Raspberry Pi ?": [
        "Restart Raspberry Pi?",
        "Reiniciar o Raspberry Pi?"
    ],
    "Mettre à jour LifeBoard ?": [
        "Update LifeBoard?",
        "Atualizar o LifeBoard?"
    ],
    "Préparation…": [
        "Preparing…",
        "Preparando…"
    ],
    "Le Raspberry Pi va redémarrer sans téléchargement ni compilation. LifeBoard se relancera automatiquement en mode kiosque.": [
        "Raspberry Pi will restart without downloading or building. LifeBoard will automatically reopen in kiosk mode.",
        "O Raspberry Pi será reiniciado sem baixar ou compilar. LifeBoard será aberto automaticamente no modo quiosque."
    ],
    "Le Raspberry Pi va compiler la nouvelle version, puis redémarrer. Ne coupe pas son alimentation.": [
        "Raspberry Pi will build the new version and restart. Do not disconnect power.",
        "O Raspberry Pi vai compilar a nova versão e reiniciar. Não desligue a alimentação."
    ],
    "À TABLE · TON ASSISTANT CUISINE": [
        "TIME TO EAT · YOUR KITCHEN ASSISTANT",
        "HORA DE COMER · SEU ASSISTENTE DE COZINHA"
    ],
    "À ton goût.": [
        "To your taste.",
        "Do seu jeito."
    ],
    "Tes envies, tes règles, ta cuisine. LifeBoard s’adapte à toi.": [
        "Your cravings, your rules, your kitchen. LifeBoard adapts to you.",
        "Suas vontades, suas regras, sua cozinha. LifeBoard se adapta a você."
    ],
    "Aller à la cuisine": [
        "Go to meals",
        "Ir para refeições"
    ],
    "Paramètres de génération": [
        "Generation settings",
        "Configurações de geração"
    ],
    "Difficulté": [
        "Difficulty",
        "Dificuldade"
    ],
    "Facile": [
        "Easy",
        "Fácil"
    ],
    "Intermédiaire": [
        "Intermediate",
        "Intermediária"
    ],
    "Avancée": [
        "Advanced",
        "Avançada"
    ],
    "Les portions peuvent être ajustées individuellement avant chaque génération. Les recettes restent sans jour imposé.": [
        "Portions can be individually adjusted before each generation. Recipes have no fixed day.",
        "As porções podem ser ajustadas individualmente antes de cada geração. As receitas não têm dia fixo."
    ],
    "Mes envies": [
        "My cravings",
        "Minhas vontades"
    ],
    "Pour ta prochaine sélection, par exemple des crêpes salées. Tu pourras choisir à quelle recette et combien de portions.": [
        "For your next selection, for example savoury crepes. Choose which recipe and how many servings.",
        "Para sua próxima seleção, por exemplo crepes salgados. Escolha a receita e quantas porções."
    ],
    "Qu’est-ce qui te ferait plaisir ?": [
        "What would you like to eat?",
        "O que você está com vontade de comer?"
    ],
    "Ajoute une envie : elle sera disponible à la prochaine génération.": [
        "Add a craving: it will be available for the next generation.",
        "Adicione uma vontade: ela estará disponível na próxima geração."
    ],
    "Les envies utilisées sont retirées après une génération réussie. Les autres restent en attente.": [
        "Used cravings are removed after successful generation. Others stay on the list.",
        "As vontades utilizadas são removidas após gerar as receitas com sucesso. As restantes ficam na lista."
    ],
    "Équipements disponibles": [
        "Available equipment",
        "Equipamentos disponíveis"
    ],
    "Coche uniquement ce que tu possèdes. Si rien n’est sélectionné, aucune restriction d’équipement n’est ajoutée.": [
        "Select only equipment you own. If nothing is selected, no equipment restrictions apply.",
        "Selecione apenas os equipamentos que você possui. Se nada for selecionado, não haverá restrição."
    ],
    "Aliments préférés": [
        "Favourite foods",
        "Alimentos favoritos"
    ],
    "Configurer ta sélection": [
        "Configure your selection",
        "Configure sua seleção"
    ],
    "Choisis les portions de chaque recette. Pour un invité, mets 4 portions sur le plat souhaité et associe éventuellement une envie.": [
        "Choose servings for each recipe. For a guest, set 4 servings for the chosen meal and optionally link a craving.",
        "Escolha as porções de cada receita. Para um convidado, coloque 4 porções no prato desejado e associe uma vontade se quiser."
    ],
    "Portions": [
        "Servings",
        "Porções"
    ],
    "Idée libre de l’IA": [
        "AI chooses",
        "Ideia livre da IA"
    ],
    "Les envies non associées ne seront pas demandées dans cette sélection.": [
        "Unassigned cravings will not be requested in this selection.",
        "As vontades não associadas não serão solicitadas nesta seleção."
    ],
    "Annuler": [
        "Cancel",
        "Cancelar"
    ],
    "Fermer la recherche": [
        "Close search",
        "Fechar busca"
    ],
    "Chargement du catalogue alimentaire…": [
        "Loading food catalogue…",
        "Carregando catálogo de alimentos…"
    ],
    "Recherche dans le catalogue…": [
        "Searching catalogue…",
        "Buscando no catálogo…"
    ],
    "Catalogue partiel disponible": [
        "Partial catalogue available",
        "Catálogo parcial disponível"
    ],
    "Suggestions alimentaires": [
        "Food suggestions",
        "Sugestões de alimentos"
    ],
    "Exclusion totale": [
        "Total exclusion",
        "Exclusão total"
    ],
    "Éviter le produit brut": [
        "Avoid unprocessed product",
        "Evitar produto in natura"
    ],
    "Exclure sauf exceptions": [
        "Exclude with exceptions",
        "Excluir com exceções"
    ],
    "Éviter si possible": [
        "Avoid if possible",
        "Evitar se possível"
    ],
    "Nombre de recettes": [
        "Number of recipes",
        "Número de receitas"
    ],
    "Portions par défaut": [
        "Default servings",
        "Porções padrão"
    ],
    "Budget total (€)": [
        "Total budget (€)",
        "Orçamento total (€)"
    ],
    "Temps maximal (min)": [
        "Maximum time (min)",
        "Tempo máximo (min)"
    ],
    "Une envie de plat…": [
        "A dish you're craving…",
        "Um prato que você deseja…"
    ],
    "Ajouter une famille": [
        "Add a food family",
        "Adicionar uma família"
    ],
    "Un aliment préféré…": [
        "A favourite food…",
        "Um alimento favorito…"
    ],
    "Configurer la sélection": [
        "Configure selection",
        "Configurar seleção"
    ],
    "Vérification des envies…": [
        "Checking cravings…",
        "Verificando vontades…"
    ],
    "Exclusions": [
        "Exclusions",
        "Exclusões"
    ],
    "Recettes": [
        "Recipes",
        "Receitas"
    ],
    "Viande obligatoire dans chaque plat": [
        "Meat required in every dish",
        "Carne obrigatória em cada prato"
    ],
    "ALIMENTATION": [
        "FOOD PREFERENCES",
        "ALIMENTAÇÃO"
    ],
    "Exclusions & exceptions": [
        "Exclusions & exceptions",
        "Exclusões e exceções"
    ],
    "Une règle pour toute une famille, avec des exceptions par sous-famille ou produit.": [
        "One rule for a whole food family, with exceptions by subgroup or product.",
        "Uma regra para toda a família, com exceções por subgrupo ou produto."
    ],
    "Mes familles": [
        "My food families",
        "Minhas famílias de alimentos"
    ],
    "Règle générale": [
        "General rule",
        "Regra geral"
    ],
    "× Exclure par défaut": [
        "× Exclude by default",
        "× Excluir por padrão"
    ],
    "Autoriser les exceptions": [
        "Allow exceptions",
        "Permitir exceções"
    ],
    "✓ Autoriser par défaut": [
        "✓ Allow by default",
        "✓ Permitir por padrão"
    ],
    "Exclure les exceptions": [
        "Exclude exceptions",
        "Excluir exceções"
    ],
    "Autres modes (préférences souples)": [
        "Other modes (flexible preferences)",
        "Outros modos (preferências flexíveis)"
    ],
    "Règles par famille": [
        "Family rules",
        "Regras por família"
    ],
    "Limiter": [
        "Limit",
        "Limitar"
    ],
    "Ton ancien mode est conservé. Choisis une règle générale ci-dessus pour passer à la gestion détaillée des sous-familles.": [
        "Your previous mode is preserved. Choose a general rule above to switch to detailed subgroup management.",
        "Seu modo anterior foi mantido. Escolha uma regra geral acima para gerenciar subgrupos em detalhes."
    ],
    "↺ Hériter": [
        "↺ Inherit",
        "↺ Herdar"
    ],
    "✓ Autoriser": [
        "✓ Allow",
        "✓ Permitir"
    ],
    "× Exclure": [
        "× Exclude",
        "× Excluir"
    ],
    "Recherche des sous-familles…": [
        "Finding subgroups…",
        "Buscando subgrupos…"
    ],
    "Produits autorisés": [
        "Allowed products",
        "Produtos permitidos"
    ],
    "Produits exclus": [
        "Excluded products",
        "Produtos excluídos"
    ],
    "✓ Autorisations": [
        "✓ Allowed",
        "✓ Permissões"
    ],
    "Aucune règle spécifique": [
        "No specific rule",
        "Nenhuma regra específica"
    ],
    "× Exclusions spécifiques": [
        "× Specific exclusions",
        "× Exclusões específicas"
    ],
    "Ajoute une famille pour commencer.": [
        "Add a food family to get started.",
        "Adicione uma família de alimentos para começar."
    ],
    "Hériter": [
        "Inherit",
        "Herdar"
    ],
    "Autoriser": [
        "Allow",
        "Permitir"
    ],
    "Exclure": [
        "Exclude",
        "Excluir"
    ],
    "Autorisé": [
        "Allowed",
        "Permitido"
    ],
    "Exclu": [
        "Excluded",
        "Excluído"
    ],
    "Mixte": [
        "Mixed",
        "Misto"
    ],
    "Autorisé par défaut": [
        "Allowed by default",
        "Permitido por padrão"
    ],
    "Produit brut exclu": [
        "Unprocessed product excluded",
        "Produto in natura excluído"
    ],
    "À éviter": [
        "To avoid",
        "Evitar"
    ],
    "Limité": [
        "Limited",
        "Limitado"
    ],
    "Exclu par défaut": [
        "Excluded by default",
        "Excluído por padrão"
    ],
    "Chargement du catalogue…": [
        "Loading catalogue…",
        "Carregando catálogo…"
    ],
    "Mode d’exclusion": [
        "Exclusion mode",
        "Modo de exclusão"
    ],
    "Rechercher dans la famille": [
        "Search in this family",
        "Buscar nesta família"
    ],
    "Ex. gyozas, jambon…": [
        "E.g. gyoza, ham…",
        "Ex.: guioza, presunto…"
    ],
    "Effacer la recherche": [
        "Clear search",
        "Limpar busca"
    ],
    "Tout replier": [
        "Collapse all",
        "Recolher tudo"
    ],
    "Tout déplier": [
        "Expand all",
        "Expandir tudo"
    ],
    "Règle individuelle": [
        "Individual rule",
        "Regra individual"
    ],
    "Hérité de la sous-famille": [
        "Inherited from subgroup",
        "Herdado do subgrupo"
    ],
    "Hérité de la règle générale": [
        "Inherited from general rule",
        "Herdado da regra geral"
    ],
    "Catalogue partiel": [
        "Partial catalogue",
        "Catálogo parcial"
    ],
    "Suggestions de secours": [
        "Fallback suggestions",
        "Sugestões alternativas"
    ],
    "Aperçu des règles IA": [
        "Preview AI rules",
        "Prévia das regras da IA"
    ],
    "Masquer": [
        "Hide",
        "Ocultar"
    ],
    "Envie potentiellement incompatible": [
        "Potentially incompatible craving",
        "Vontade possivelmente incompatível"
    ],
    "Autoriser exceptionnellement ces aliments pour ce plat ? Sans confirmation, tes exclusions restent actives.": [
        "Allow these foods exceptionally for this meal? Without confirmation, exclusions remain active.",
        "Permitir estes alimentos excepcionalmente para este prato? Sem confirmação, as exclusões continuam ativas."
    ],
    "Recherche des conflits dans le catalogue…": [
        "Checking for conflicts in the catalogue…",
        "Verificando conflitos no catálogo…"
    ],
    "Famille à déroger": [
        "Family to override",
        "Família para abrir exceção"
    ],
    "Aliment précis à autoriser": [
        "Specific food to allow",
        "Alimento específico a permitir"
    ],
    "Autoriser pour ce plat": [
        "Allow for this meal",
        "Permitir para este prato"
    ],
    "Valable uniquement pour cette recette et cette génération.": [
        "Only valid for this recipe and this generation.",
        "Válido apenas para esta receita e esta geração."
    ],
    "+ Autorisation ponctuelle manuelle": [
        "+ Manual one-time permission",
        "+ Permissão pontual manual"
    ],
    "APPLICATION ANDROID": [
        "ANDROID APP",
        "APLICATIVO ANDROID"
    ],
    "Installe l’application sur un nouveau téléphone ou télécharge l’APK fourni avec cette version de LifeBoard pour la mettre à jour.": [
        "Install the app on a new phone or download the APK bundled with this LifeBoard version to update it.",
        "Instale o aplicativo em um novo celular ou baixe o APK desta versão do LifeBoard para atualizá-lo."
    ],
    "Installer ou mettre à jour": [
        "Install or update",
        "Instalar ou atualizar"
    ],
    "Télécharger l’application": [
        "Download the app",
        "Baixar o aplicativo"
    ],
    "Scanne le QR code avec ton téléphone Android connecté au même réseau Wi-Fi. Le téléchargement de l’APK se lance depuis son navigateur.": [
        "Scan the QR code with an Android phone connected to the same Wi-Fi network. The APK downloads from its browser.",
        "Escaneie o QR code com seu celular Android conectado à mesma rede Wi-Fi. O APK será baixado pelo navegador."
    ],
    "Télécharger l’APK directement": [
        "Download APK directly",
        "Baixar APK diretamente"
    ],
    "Pour une mise à jour, installe l’APK par-dessus l’application existante.": [
        "To update, install the APK over the existing app.",
        "Para atualizar, instale o APK sobre o aplicativo existente."
    ],
    "Réessayer": [
        "Try again",
        "Tentar novamente"
    ],
    "Préparation du lien de téléchargement…": [
        "Preparing download link…",
        "Preparando link para download…"
    ],
    "Impossible de trouver l’adresse réseau de LifeBoard.": [
        "Unable to find LifeBoard's network address.",
        "Não foi possível encontrar o endereço de rede do LifeBoard."
    ],
    "Adresse réseau indisponible. Vérifie la connexion du Raspberry Pi.": [
        "Network address unavailable. Check Raspberry Pi's connection.",
        "Endereço de rede indisponível. Verifique a conexão do Raspberry Pi."
    ],
    "Télécharger LifeBoard Mobile": [
        "Download LifeBoard Mobile",
        "Baixar LifeBoard Mobile"
    ],
    "Tape au moins deux lettres, par exemple « Li ».": [
        "Enter at least two letters, for example “Li”.",
        "Digite pelo menos duas letras, por exemplo “Li”."
    ],
    "Recherche des villes…": [
        "Searching cities…",
        "Buscando cidades…"
    ],
    "Aucune ville trouvée. Essaie un nom plus précis ou ajoute le pays.": [
        "No city found. Try a more specific name or add the country.",
        "Nenhuma cidade encontrada. Tente um nome mais preciso ou adicione o país."
    ],
    "Ville pour la météo": [
        "Weather city",
        "Cidade para a previsão do tempo"
    ],
    "Ville sélectionnée": [
        "Selected city",
        "Cidade selecionada"
    ],
    "Les coordonnées sont récupérées automatiquement. Recherche mondiale.": [
        "Coordinates are retrieved automatically. Worldwide search.",
        "As coordenadas são obtidas automaticamente. Busca mundial."
    ],
    "Données géographiques : OpenStreetMap / Photon, Open-Meteo.": [
        "Geographic data: OpenStreetMap / Photon, Open-Meteo.",
        "Dados geográficos: OpenStreetMap / Photon, Open-Meteo."
    ],
    "Recherche indisponible": [
        "Search unavailable",
        "Busca indisponível"
    ],
    "Suggestions de villes": [
        "City suggestions",
        "Sugestões de cidades"
    ],
    "Localité": [
        "Locality",
        "Localidade"
    ],
    "Rechercher une ville ou un village…": [
        "Search for a city or town…",
        "Buscar uma cidade ou vila…"
    ],
    "Rechercher une ville ou un village": [
        "Search for a city or town",
        "Buscar uma cidade ou vila"
    ],
    "Localisation enregistrée": [
        "Saved location",
        "Localização salva"
    ],
    "Retirer la ville": [
        "Remove city",
        "Remover cidade"
    ],
    "Choisir une ville ou un village": [
        "Choose a city or town",
        "Escolher uma cidade ou vila"
    ],
    "Mises à jour du système": [
        "System updates",
        "Atualizações do sistema"
    ],
    "Paquets du système, indépendamment de LifeBoard. Une autorisation administrateur du système peut être demandée à l’écran.": [
        "System packages, independent of LifeBoard. Administrator authorization may be requested on screen.",
        "Pacotes do sistema, independentes do LifeBoard. A autorização do administrador pode ser solicitada na tela."
    ],
    "Voir les paquets": [
        "View packages",
        "Ver pacotes"
    ],
    "Redémarrage recommandé.": [
        "Restart recommended.",
        "Reinicialização recomendada."
    ],
    "Finalisation en cours : attends la confirmation avant de redémarrer.": [
        "Finishing: wait for confirmation before restarting.",
        "Finalizando: aguarde a confirmação antes de reiniciar."
    ],
    "En attente des premières informations de progression fournies par APT.": [
        "Waiting for initial progress information from APT.",
        "Aguardando as primeiras informações de progresso do APT."
    ],
    "Journal de l’opération": [
        "Operation log",
        "Registro da operação"
    ],
    "L’autorisation graphique polkit (pkexec) n’est pas disponible.": [
        "Graphical authorization through polkit (pkexec) is unavailable.",
        "A autorização gráfica do polkit (pkexec) não está disponível."
    ],
    "Actualiser la liste": [
        "Refresh list",
        "Atualizar lista"
    ],
    "Installer les mises à jour": [
        "Install updates",
        "Instalar atualizações"
    ],
    "Dernières lignes": [
        "Latest lines",
        "Últimas linhas"
    ],
    "Installer les mises à jour de Raspberry Pi OS ? Garde le Raspberry Pi alimenté.": [
        "Install Raspberry Pi OS updates? Keep Raspberry Pi powered.",
        "Instalar atualizações do Raspberry Pi OS? Mantenha o Raspberry Pi ligado."
    ],
    "Autorisation système requise…": [
        "System authorization required…",
        "Autorização do sistema necessária…"
    ],
    "Téléchargement": [
        "Download",
        "Download"
    ],
    "Installation et configuration": [
        "Installation and configuration",
        "Instalação e configuração"
    ],
    "Installation en cours": [
        "Installing",
        "Instalando"
    ],
    "Opération terminée": [
        "Operation complete",
        "Operação concluída"
    ],
    "Suivi en direct": [
        "Live tracking",
        "Acompanhamento ao vivo"
    ],
    "Défilement manuel": [
        "Manual scrolling",
        "Rolagem manual"
    ],
    "Fermer le journal": [
        "Close log",
        "Fechar registro"
    ],
    "Mode présentation": [
        "Presentation mode",
        "Modo apresentação"
    ],
    "Bienvenue sur LifeBoard": [
        "Welcome to LifeBoard",
        "Boas-vindas ao LifeBoard"
    ],
    "Choisir une ville pour la météo": [
        "Choose a weather city",
        "Escolher uma cidade para o clima"
    ],
    "Connexion réseau": [
        "Network connection",
        "Conexão de rede"
    ],
    "Diagnostic des mises à jour": [
        "Update diagnostics",
        "Diagnóstico das atualizações"
    ],
    "Aucune route par défaut détectée.": [
        "No default route detected.",
        "Nenhuma rota padrão detectada."
    ],
    "Ouvre l’éditeur natif du Raspberry Pi pour gérer les profils Wi-Fi, Ethernet, l’adresse IP et les DNS. Les paramètres et mots de passe restent gérés par le système.": [
        "Open Raspberry Pi's native editor to manage Wi-Fi profiles, Ethernet, IP address and DNS. Settings and passwords remain managed by the system.",
        "Abra o editor nativo do Raspberry Pi para gerenciar perfis Wi-Fi, Ethernet, endereço IP e DNS. Configurações e senhas continuam gerenciadas pelo sistema."
    ],
    "Disponible depuis l’écran local du Raspberry Pi.": [
        "Available from Raspberry Pi's local screen.",
        "Disponível na tela local do Raspberry Pi."
    ],
    "L’éditeur natif n’est pas détecté dans cette session. Utilise les réglages réseau du bureau Raspberry Pi.": [
        "The native editor was not detected in this session. Use the Raspberry Pi desktop network settings.",
        "O editor nativo não foi detectado nesta sessão. Use as configurações de rede da área de trabalho do Raspberry Pi."
    ],
    "Les réglages réseau sont disponibles sur l’écran local du Raspberry Pi.": [
        "Network settings are available from Raspberry Pi's local screen.",
        "As configurações de rede estão disponíveis na tela local do Raspberry Pi."
    ],
    "Le Raspberry Pi ne parvient pas à résoudre github.com. Les mises à jour sont momentanément bloquées.": [
        "Raspberry Pi cannot resolve github.com. Updates are temporarily blocked.",
        "O Raspberry Pi não consegue resolver github.com. As atualizações estão temporariamente bloqueadas."
    ],
    "La résolution DNS fonctionne, mais GitHub ne répond pas correctement en HTTPS.": [
        "DNS resolution works, but GitHub does not respond correctly over HTTPS.",
        "A resolução DNS funciona, mas o GitHub não responde corretamente via HTTPS."
    ],
    "Déconnecté": [
        "Disconnected",
        "Desconectado"
    ],
    "Aucune connexion réseau active n’a été détectée.": [
        "No active network connection detected.",
        "Nenhuma conexão de rede ativa detectada."
    ],
    "Non vérifié": [
        "Not checked",
        "Não verificado"
    ],
    "L’accès Internet n’a pas pu être confirmé.": [
        "Internet access could not be confirmed.",
        "Não foi possível confirmar o acesso à Internet."
    ],
    "Réseau indisponible": [
        "Network unavailable",
        "Rede indisponível"
    ],
    "Impossible d’ouvrir les réglages": [
        "Unable to open settings",
        "Não foi possível abrir as configurações"
    ],
    "Les réglages réseau sont ouverts sur le Raspberry Pi. Si la fenêtre est derrière LifeBoard, utilise Alt + Tab pour l’afficher.": [
        "Network settings are open on Raspberry Pi. If the window is behind LifeBoard, use Alt + Tab.",
        "As configurações de rede estão abertas no Raspberry Pi. Se a janela estiver atrás do LifeBoard, use Alt + Tab."
    ],
    "Impossible d’ouvrir les réglages.": [
        "Unable to open settings.",
        "Não foi possível abrir as configurações."
    ],
    "État inconnu": [
        "Unknown state",
        "Estado desconhecido"
    ],
    "Réseau": [
        "Network",
        "Rede"
    ],
    "Non connecté": [
        "Not connected",
        "Não conectado"
    ],
    "Fermer la connexion réseau": [
        "Close network connection",
        "Fechar conexão de rede"
    ],
    "Impossible de récupérer l’état réseau du Raspberry Pi.": [
        "Unable to retrieve Raspberry Pi's network status.",
        "Não foi possível obter o estado da rede do Raspberry Pi."
    ],
    "Vérification en cours…": [
        "Checking…",
        "Verificando…"
    ],
    "Résolution de github.com": [
        "Resolve github.com",
        "Resolução de github.com"
    ],
    "Accès HTTPS à GitHub": [
        "GitHub HTTPS access",
        "Acesso HTTPS ao GitHub"
    ],
    "En attente du diagnostic": [
        "Waiting for diagnostics",
        "Aguardando diagnóstico"
    ],
    "Échec": [
        "Failed",
        "Falha"
    ],
    "Non testé": [
        "Not tested",
        "Não testado"
    ],
    "Évolution de la température": [
        "Temperature trend",
        "Evolução da temperatura"
    ],
    "PRÉVISIONS LOCALES": [
        "LOCAL FORECAST",
        "PREVISÃO LOCAL"
    ],
    "Renseigne ta ville ou ton village": [
        "Enter your city or town",
        "Informe sua cidade ou vila"
    ],
    "Choisis une localisation pour retrouver les prévisions locales.": [
        "Choose a location to see local forecasts.",
        "Escolha uma localização para ver a previsão local."
    ],
    "Choisir ma ville": [
        "Choose my city",
        "Escolher minha cidade"
    ],
    "Actualiser": [
        "Refresh",
        "Atualizar"
    ],
    "En ce moment": [
        "Right now",
        "Neste momento"
    ],
    "Les dernières prévisions sont affichées. Actualisation momentanément indisponible.": [
        "Showing the latest forecast. Refresh is temporarily unavailable.",
        "Exibindo a última previsão. Atualização temporariamente indisponível."
    ],
    "Les 7 prochains jours": [
        "Next 7 days",
        "Próximos 7 dias"
    ],
    "Sélectionne un jour pour son détail heure par heure.": [
        "Choose a day for its hourly details.",
        "Selecione um dia para ver os detalhes por hora."
    ],
    "Température, conditions, risque de pluie et vent": [
        "Temperature, conditions, chance of rain and wind",
        "Temperatura, condições, chance de chuva e vento"
    ],
    "Maintenant": [
        "Now",
        "Agora"
    ],
    "Source : Open-Meteo · Heure locale · Prévisions actualisées automatiquement": [
        "Source: Open-Meteo · Local time · Automatically refreshed forecasts",
        "Fonte: Open-Meteo · Hora local · Previsão atualizada automaticamente"
    ],
    "Courbe des températures horaires": [
        "Hourly temperature chart",
        "Gráfico de temperatura por hora"
    ],
    "Météo momentanément indisponible": [
        "Weather temporarily unavailable",
        "Clima temporariamente indisponível"
    ],
    "Chargement des prévisions…": [
        "Loading forecast…",
        "Carregando previsão…"
    ],
    "Une nouvelle tentative sera effectuée automatiquement.": [
        "Will try again automatically.",
        "Uma nova tentativa será feita automaticamente."
    ],
    "Récupération des prévisions de la semaine.": [
        "Fetching the weekly forecast.",
        "Obtendo a previsão da semana."
    ],
    "Humidité": [
        "Humidity",
        "Umidade"
    ],
    "Aujourd’hui": [
        "Today",
        "Hoje"
    ],
    "Ciel dégagé": [
        "Clear sky",
        "Céu limpo"
    ],
    "Éclaircies": [
        "Partly cloudy",
        "Parcialmente nublado"
    ],
    "Couvert": [
        "Overcast",
        "Nublado"
    ],
    "Brouillard": [
        "Fog",
        "Neblina"
    ],
    "Bruine": [
        "Drizzle",
        "Garoa"
    ],
    "Pluie": [
        "Rain",
        "Chuva"
    ],
    "Neige": [
        "Snow",
        "Neve"
    ],
    "Orages": [
        "Thunderstorms",
        "Trovoadas"
    ],
    "Variable": [
        "Variable",
        "Variável"
    ],
    "Vent": [
        "Wind",
        "Vento"
    ],
    "Langue de l’interface": [
        "Interface language",
        "Idioma da interface"
    ],
    "Français": [
        "French",
        "Francês"
    ],
    "Langue": [
        "Language",
        "Idioma"
    ],
    "Les nouvelles recettes seront générées dans la langue choisie. Les recettes déjà enregistrées ne sont pas modifiées.": [
        "New recipes will be generated in the selected language. Existing saved recipes are not changed.",
        "Novas receitas serão geradas no idioma escolhido. As receitas já salvas não serão alteradas."
    ],
    "Bonjour": [
        "Hello",
        "Olá"
    ],
    "Utilisateur": [
        "User",
        "Usuário"
    ],
    "Météo à {city}": [
        "Weather in {city}",
        "Clima em {city}"
    ],
    "Ponctuelle": [
        "One-time",
        "Pontual"
    ],
    "Tous les {count} j": [
        "Every {count} days",
        "A cada {count} dias"
    ],
    "Tous les {count} jours": [
        "Every {count} days",
        "A cada {count} dias"
    ],
    "Fait le {date}": [
        "Done on {date}",
        "Feito em {date}"
    ],
    "Supprimer": [
        "Remove",
        "Remover"
    ],
    "Cocher": [
        "Check",
        "Marcar"
    ],
    "{count} portions": [
        "{count} servings",
        "{count} porções"
    ],
    "Images": [
        "Images",
        "Imagens"
    ],
    "{count} article(s) restant(s) à acheter.": [
        "{count} items left to buy.",
        "{count} itens restantes para comprar."
    ],
    "{count} tâche(s) en attente": [
        "{count} pending tasks",
        "{count} tarefas pendentes"
    ],
    "Étape": [
        "Step",
        "Etapa"
    ],
    "{count} mise(s) à jour en attente": [
        "{count} pending update(s)",
        "{count} atualização(ões) pendente(s)"
    ],
    "Branche": [
        "Branch",
        "Branch"
    ],
    "Dernière vérification": [
        "Last checked",
        "Última verificação"
    ],
    "{count} en attente": [
        "{count} pending",
        "{count} pendente(s)"
    ],
    "{count} familles": [
        "{count} families",
        "{count} famílias"
    ],
    "{count} plats · {budget} €": [
        "{count} meals · €{budget}",
        "{count} pratos · €{budget}"
    ],
    "{count} équipements": [
        "{count} appliances",
        "{count} equipamentos"
    ],
    "Ajouter un produit pour {family}": [
        "Add a product for {family}",
        "Adicionar um produto para {family}"
    ],
    "Recette": [
        "Recipe",
        "Receita"
    ],
    "Envie": [
        "Craving",
        "Vontade"
    ],
    "Générer {count} recettes": [
        "Generate {count} recipes",
        "Gerar {count} receitas"
    ],
    "Règle": [
        "Rule",
        "Regra"
    ],
    "{groups} sous-famille(s) · {products} produits à explorer": [
        "{groups} subgroups · {products} products to explore",
        "{groups} subgrupos · {products} produtos para explorar"
    ],
    "Retirer": [
        "Remove",
        "Remover"
    ],
    "Maximum de recettes": [
        "Maximum recipes",
        "Máximo de receitas"
    ],
    "Tout produit de la famille {family} est exclu par défaut, même s’il n’est pas encore recensé.": [
        "Every product in the {family} family is excluded by default, even if not yet listed.",
        "Todo produto da família {family} é excluído por padrão, mesmo que ainda não esteja listado."
    ],
    "Tout produit de la famille {family} est autorisé par défaut, sauf exclusion explicite.": [
        "Every product in the {family} family is allowed by default unless explicitly excluded.",
        "Todo produto da família {family} é permitido por padrão, salvo exclusão explícita."
    ],
    "Les règles individuelles sont prioritaires.": [
        "Individual rules take priority.",
        "As regras individuais têm prioridade."
    ],
    "Aucun produit recensé ; la règle générale reste applicable.": [
        "No products listed; the general rule still applies.",
        "Nenhum produto listado; a regra geral continua aplicável."
    ],
    "Afficher": [
        "Show",
        "Mostrar"
    ],
    "Classification indicative issue du catalogue.": [
        "Indicative classification from the catalogue.",
        "Classificação indicativa do catálogo."
    ],
    "Résumé des règles": [
        "Rule summary",
        "Resumo das regras"
    ],
    "famille": [
        "family",
        "família"
    ],
    "Mode existant conservé": [
        "Existing mode preserved",
        "Modo existente preservado"
    ],
    "Retirer l’autorisation temporaire {product}": [
        "Remove temporary permission for {product}",
        "Remover permissão temporária para {product}"
    ],
    "{count} paquet(s) à mettre à jour": [
        "{count} package(s) to update",
        "{count} pacote(s) para atualizar"
    ],
    "Configuration réseau": [
        "Network configuration",
        "Configuração de rede"
    ],
    "Ouvrir les réglages réseau": [
        "Open network settings",
        "Abrir configurações de rede"
    ],
    "Vérifié à {time}": [
        "Checked at {time}",
        "Verificado às {time}"
    ],
    "Connexion Internet": [
        "Internet connection",
        "Conexão à internet"
    ],
    "Températures de {min} à {max}": [
        "Temperatures from {min} to {max}",
        "Temperaturas de {min} a {max}"
    ],
    "Produits bruts / frais": [
        "Raw / fresh products",
        "Produtos in natura / frescos"
    ],
    "Charcuteries": [
        "Deli meats",
        "Frios e embutidos"
    ],
    "Produits panés": [
        "Breaded products",
        "Produtos empanados"
    ],
    "Plats préparés": [
        "Prepared meals",
        "Pratos preparados"
    ],
    "Sauces, bouillons et condiments": [
        "Sauces, stocks and condiments",
        "Molhos, caldos e condimentos"
    ],
    "Produits transformés": [
        "Processed products",
        "Produtos processados"
    ],
    "Autres produits du catalogue": [
        "Other catalogue products",
        "Outros produtos do catálogo"
    ],
    "Configurer le réseau dans LifeBoard": [
        "Configure network in LifeBoard",
        "Configurar rede no LifeBoard"
    ],
    "Wi-Fi, DHCP, IPv4 statique et DNS. Les paramètres sont appliqués par NetworkManager.": [
        "Wi-Fi, DHCP, static IPv4 and DNS. Settings are applied by NetworkManager.",
        "Wi-Fi, DHCP, IPv4 estático e DNS. As configurações são aplicadas pelo NetworkManager."
    ],
    "Le Wi-Fi est bloqué ou indisponible au niveau du matériel.": [
        "Wi-Fi is blocked or unavailable at hardware level.",
        "O Wi-Fi está bloqueado ou indisponível no hardware."
    ],
    "Se connecter": [
        "Connect",
        "Conectar"
    ],
    "Mode IPv4": [
        "IPv4 mode",
        "Modo IPv4"
    ],
    "Automatique (DHCP)": [
        "Automatic (DHCP)",
        "Automático (DHCP)"
    ],
    "Statique": [
        "Static",
        "Estático"
    ],
    "Appliquer les réglages": [
        "Apply settings",
        "Aplicar configurações"
    ],
    "Wi-Fi activé. Reconnexion automatique au réseau enregistré si disponible.": [
        "Wi-Fi enabled. Reconnects to saved network if available.",
        "Wi-Fi ativado. Reconecta automaticamente à rede salva, se disponível."
    ],
    "Wi-Fi désactivé. LifeBoard reste accessible sur localhost.": [
        "Wi-Fi disabled. LifeBoard remains accessible on localhost.",
        "Wi-Fi desativado. LifeBoard continua acessível em localhost."
    ],
    "Connexion en cours…": [
        "Connecting…",
        "Conectando…"
    ],
    "Connexion Wi-Fi établie.": [
        "Wi-Fi connected.",
        "Wi-Fi conectado."
    ],
    "Appliquer les réglages ? La connexion peut être interrompue quelques instants.": [
        "Apply settings? Connection may be interrupted briefly.",
        "Aplicar configurações? A conexão pode ser interrompida brevemente."
    ],
    "Configuration appliquée.": [
        "Configuration applied.",
        "Configuração aplicada."
    ],
    "État à vérifier": [
        "Status to check",
        "Estado a verificar"
    ],
    "Activé": [
        "Enabled",
        "Ativado"
    ],
    "Désactivé": [
        "Disabled",
        "Desativado"
    ],
    "Arrêter le Wi-Fi": [
        "Turn off Wi-Fi",
        "Desativar Wi-Fi"
    ],
    "Activer le Wi-Fi": [
        "Turn on Wi-Fi",
        "Ativar Wi-Fi"
    ],
    "Veuillez patienter…": [
        "Please wait…",
        "Aguarde…"
    ],
    "Afficher les réseaux et profils": [
        "Show networks and profiles",
        "Mostrar redes e perfis"
    ],
    "Ce réseau est déjà connecté.": [
        "This network is already connected.",
        "Esta rede já está conectada."
    ],
    "· Connecté": [
        "· Connected",
        "· Conectado"
    ],
    "· Enregistré": [
        "· Saved",
        "· Salvo"
    ],
    "Mot de passe": [
        "Password",
        "Senha"
    ],
    "Internet OK": [
        "Internet OK",
        "Internet OK"
    ],
    "Le Raspberry Pi peut joindre GitHub.": [
        "Raspberry Pi can reach GitHub.",
        "O Raspberry Pi consegue acessar o GitHub."
    ],
    "DNS indisponible": [
        "DNS unavailable",
        "DNS indisponível"
    ],
    "GitHub inaccessible": [
        "GitHub unreachable",
        "GitHub inacessível"
    ],
    "Bouillons et sauces": [
        "Stocks and sauces",
        "Caldos e molhos"
    ],
    "Autres produits transformés": [
        "Other processed products",
        "Outros produtos processados"
    ],
    "Produit brut, découpes fraîches ou surgelées non préparées.": [
        "Unprocessed product, fresh or frozen unprepared cuts.",
        "Produto in natura, cortes frescos ou congelados sem preparo."
    ],
    "Charcuteries, salaisons, jambons, saucisses et viandes fumées.": [
        "Deli meats, cured meats, ham, sausages and smoked meats.",
        "Frios, carnes curadas, presunto, linguiças e carnes defumadas."
    ],
    "Nuggets, tenders, cordons-bleus et produits panés.": [
        "Nuggets, tenders, cordon bleu and breaded products.",
        "Nuggets, tiras, cordon bleu e produtos empanados."
    ],
    "Plats composés et recettes prêtes, y compris gyozas, nems, raviolis et pizzas.": [
        "Prepared meals including gyoza, spring rolls, ravioli and pizza.",
        "Pratos prontos, incluindo guioza, rolinhos primavera, ravióli e pizza."
    ],
    "Bouillons, fonds, extraits, sauces et condiments.": [
        "Broths, stocks, extracts, sauces and condiments.",
        "Caldos, fundos, extratos, molhos e condimentos."
    ],
    "Conserves, produits cuits ou transformés non classés précédemment.": [
        "Canned, cooked or processed foods not classified above.",
        "Conservas, alimentos cozidos ou processados não classificados acima."
    ],
    "Autres produits identifiés de la famille ; ne présume pas que tout produit inconnu appartient à cette catégorie.": [
        "Other identified family products; unknown products do not automatically belong here.",
        "Outros produtos identificados da família; produtos desconhecidos não pertencem automaticamente a esta categoria."
    ],
    "Open Food Facts · copie locale": [
        "Open Food Facts · local copy",
        "Open Food Facts · cópia local"
    ],
    "Plaques de cuisson": [
        "Stovetop",
        "Fogão"
    ],
    "Poêle": [
        "Frying pan",
        "Frigideira"
    ],
    "Casserole": [
        "Saucepan",
        "Panela"
    ],
    "Four": [
        "Oven",
        "Forno"
    ],
    "Micro-ondes": [
        "Microwave",
        "Micro-ondas"
    ],
    "Friteuse": [
        "Deep fryer",
        "Fritadeira"
    ],
    "Grill / plancha": [
        "Grill / griddle",
        "Grelha / chapa"
    ],
    "Autocuiseur / Cookeo": [
        "Pressure cooker / Cookeo",
        "Panela de pressão / Cookeo"
    ],
    "Robot cuiseur": [
        "Cooking food processor",
        "Processador com função de cozinhar"
    ],
    "Mixeur": [
        "Hand blender",
        "Mixer"
    ],
    "Cuiseur à riz": [
        "Rice cooker",
        "Panela elétrica de arroz"
    ],
    "Appareil à croque-monsieur": [
        "Sandwich maker",
        "Sanduicheira"
    ],
    "Crêpière": [
        "Crepe maker",
        "Crepeira"
    ],
    "Bouilloire": [
        "Kettle",
        "Chaleira elétrica"
    ],
    "Grille-pain": [
        "Toaster",
        "Torradeira"
    ],
    "Aucune suggestion. Tu peux ajouter ton propre terme avec le bouton +.": [
        "No suggestions. Add your own term using the + button.",
        "Nenhuma sugestão. Adicione seu próprio termo usando o botão +."
    ],
    "Catalogue Open Food Facts en cache local": [
        "Open Food Facts catalogue cached locally",
        "Catálogo Open Food Facts em cache local"
    ],
    "Suggestions de secours · catalogue indisponible": [
        "Fallback suggestions · catalogue unavailable",
        "Sugestões alternativas · catálogo indisponível"
    ],
    "Ex. saumon": [
        "E.g. salmon",
        "Ex.: salmão"
    ],
    "Connexion": [
        "Connection",
        "Conexão"
    ],
    "Signal Wi-Fi": [
        "Wi-Fi signal",
        "Sinal Wi-Fi"
    ],
    "Interface": [
        "Interface",
        "Interface"
    ],
    "Adresse IP": [
        "IP address",
        "Endereço IP"
    ],
    "Passerelle": [
        "Gateway",
        "Gateway"
    ],
    "Ressenti": [
        "Feels like",
        "Sensação térmica"
    ],
    "Mot de passe Wi-Fi": [
        "Wi-Fi password",
        "Senha do Wi-Fi"
    ],
    "Adresse IPv4": [
        "IPv4 address",
        "Endereço IPv4"
    ],
    "Patiente…": [
        "Please wait…",
        "Aguarde…"
    ],
    "Modifier": [
        "Edit",
        "Editar"
    ],
    "{count} recettes libres · budget {budget} € · sans jour attribué": [
        "{count} flexible recipes · €{budget} budget · no assigned day",
        "{count} receitas livres · orçamento de €{budget} · sem dia fixo"
    ],
    "par défaut": [
        "by default",
        "por padrão"
    ],
    "exclure": [
        "exclude",
        "excluir"
    ],
    "autoriser": [
        "allow",
        "permitir"
    ],
    "exclusion totale": [
        "total exclusion",
        "exclusão total"
    ],
    "exclure sauf": [
        "exclude except",
        "excluir exceto"
    ],
    "Mise à jour": [
        "Update",
        "Atualização"
    ],
    "LifeBoard — Maison & cuisine": [
        "LifeBoard — Home & meals",
        "LifeBoard — Casa e refeições"
    ],
    "{count} à faire · {done} terminées": [
        "{count} to do · {done} done",
        "{count} a fazer · {done} concluídas"
    ],
    "{count} autres produits": [
        "{count} more products",
        "Mais {count} produtos"
    ],
    "Sauvegardé": [
        "Saved",
        "Salvo"
    ],
    "Vérification des mises à jour": [
        "Checking for updates",
        "Verificando atualizações"
    ],
    "Éteindre": ["Shut down", "Desligar"],
    "Éteindre le Raspberry Pi ?": ["Shut down the Raspberry Pi?", "Desligar o Raspberry Pi?"],
    "Arrêt en cours": ["Shutting down", "Desligando"],
    "Préparation de l’arrêt…": ["Preparing shutdown…", "Preparando desligamento…"],
    "Arrêt propre du Raspberry Pi…": ["Safely shutting down the Raspberry Pi…", "Desligando o Raspberry Pi com segurança…"],
    "Arrêt demandé. Attends l’extinction complète du Raspberry Pi.": ["Shutdown requested. Wait until the Raspberry Pi has fully shut down.", "Desligamento solicitado. Aguarde o Raspberry Pi desligar completamente."],
    "L’arrêt est disponible depuis l’écran local du Raspberry Pi.": ["Shutdown is available from the Raspberry Pi's local screen.", "O desligamento está disponível na tela local do Raspberry Pi."],
    "Le Raspberry Pi va s’éteindre proprement, sans redémarrage ni mise à jour. Attends l’arrêt complet avant de débrancher l’alimentation.": ["The Raspberry Pi will shut down safely, without restarting or updating. Wait until it has fully shut down before unplugging it.", "O Raspberry Pi será desligado com segurança, sem reinicialização nem atualização. Aguarde o desligamento completo antes de desconectar a alimentação."],
    "Pour rallumer le Raspberry Pi, utilise son bouton d’alimentation ou rebranche-le après son arrêt complet.": ["To turn the Raspberry Pi back on, use its power button or reconnect it after shutdown.", "Para ligar o Raspberry Pi novamente, use o botão de energia ou reconecte-o após o desligamento completo."],
    "L’opération n’a pas démarré. Réessaie.": ["The operation did not start. Try again.", "A operação não iniciou. Tente novamente."],
    "Impossible d’éteindre le Raspberry Pi : autorisation système requise.": ["Unable to shut down the Raspberry Pi: system authorization required.", "Não foi possível desligar o Raspberry Pi: autorização do sistema necessária."],
    "Une mise à jour LifeBoard est déjà préparée. Termine cette mise à jour avant d’éteindre le Raspberry Pi.": ["A LifeBoard update is already prepared. Finish the update before shutting down the Raspberry Pi.", "Uma atualização do LifeBoard já está preparada. Conclua a atualização antes de desligar o Raspberry Pi."],
    "Synchronisation mobile": ["Mobile synchronization", "Sincronização móvel"],
    "Connecter un téléphone": ["Connect a phone", "Conectar um celular"],
    "Connecte ton téléphone sur ton réseau domestique pour synchroniser tes courses, recettes, envies et tâches.": ["Connect your phone on your home network to sync shopping, recipes, cravings and tasks.", "Conecte seu celular à rede doméstica para sincronizar compras, receitas, vontades e tarefas."],
    "Connexion mobile indisponible. Utilise l’écran local du Raspberry Pi.": ["Mobile connection unavailable. Use the Raspberry Pi's local screen.", "Conexão móvel indisponível. Use a tela local do Raspberry Pi."],
    "Dans LifeboardMobile, ouvre les paramètres puis scanne ce QR code. Ne le partage pas hors de ton foyer.": ["Open settings in LifeboardMobile and scan this QR code. Do not share it outside your home.", "Abra as configurações do LifeboardMobile e escaneie este QR code. Não o compartilhe fora de casa."],
    "Déconnecter tous les téléphones déjà associés ?": ["Disconnect all previously paired phones?", "Desconectar todos os celulares associados?"],
    "Renouveler la clé de connexion": ["Renew connection key", "Renovar chave de conexão"],
    "Connexion interrompue": [
        "Connection interrupted",
        "Conexão interrompida"
    ]
};

export type TranslationParams = Record<string, string | number>;
export function translate(language: Language, message: string, params: TranslationParams = {}): string {
    const translations = Object.prototype.hasOwnProperty.call(dictionary, message) ? dictionary[message] : undefined;
    const value = language === "fr" || !translations ? message : translations[language === "en" ? 0 : 1];
    return value.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (original, key) => Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : original);
}
