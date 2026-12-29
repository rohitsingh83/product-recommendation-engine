"""Reading a product title: what it is, its pattern and its colours."""
import re

# The first rule that matches wins, so narrow names come before broad ones.
KINDS = [
    ("hook", r"key ?rings?"),
    ("lights", r"(string|set) of \d+ .*lights?|lights? string"),
    ("game", r"jigsaws?"),
    ("pencils", r"colou?r(ing)? pencils|chalks?( sticks)?"),
    ("tin", r"puncture repair kit|first aid kit"),
    ("cakecases", r"cake ?cases?|baking cases|muffin cases"),
    ("cakestand", r"cake ?stands?"),
    ("lunchbag", r"lunch ?bags?"),
    ("lunchbox", r"lunch ?box(es)?|snack ?box(es)?|bento"),
    ("hotwater", r"hot water bottles?|hand ?warmers?|heat pack"),
    ("tlight", r"t-?lights?|tea ?lights?|candle ?holders?|candlesticks?|candle ?sticks?|votives?|candleholders?|candle pots?|candle plates?"),
    ("lantern", r"lanterns?"),
    ("incense", r"incense|joss"),
    ("soap", r"soaps?|bath (salts?|sponge|cubes)|toothbrush\w*|sponges?"),
    ("candle", r"candles?|chocolatecandle"),
    ("doormat", r"door ?mats?"),
    ("knob", r"(drawer )?knobs?|door ?knobs?"),
    ("wrap", r"wrapping|gift ?wrap|wrap|ribbons?|tissue"),
    ("tape", r"tape"),
    ("napkins", r"napkins?|serviettes?|paper plates|paper cups?|pocket tissues|tissues"),
    ("cutlery", r"cutlery|spoons?|forks?|kniv?f?es?|knife|spatulas?|whisk|servers?|ladle|tongs|rolling pin|chopsticks"),
    ("teapot", r"tea ?pots?|kettle|cafetiere|coffee pot"),
    ("eggcup", r"egg ?cups?|egg holder"),
    ("teacup", r"tea ?cups?|cup (and|&) saucers?|cup\+saucer|saucers?|tea set|cups"),
    ("coaster", r"coasters?|placemats?|place ?mats?|trivets?|place ?settings?"),
    ("mug", r"mugs?|beakers?|tumblers?|cup|(wine|tea|shot|gin|aperitif|liqueur|champagne|ball|hiball|port|sherry) ?glass(es)?|goblets?"),
    ("clock", r"clocks?|watch(es)?|egg timer|timer"),
    ("thermometer", r"thermometers?|barometer"),
    ("scales", r"scales?"),
    ("frame", r"(photo|picture|pic)?\s*frames?|photo ?(cube|album|clip)s?|albums?|cornice"),
    ("mirror", r"mirrors?"),
    ("bunting", r"bunting|flags"),
    ("garland", r"garlands?|paper ?chains?|chains? of|wreaths?|streamers?|strings? of|decoration ?string"),
    ("lights", r"lights?|lamps?|chandeliers?|lampshades?|night ?light|torch(es)?|disco ?ball"),
    ("necklace", r"necklaces?|necklac|pendants?|lariat|choker"),
    ("bracelet", r"bracelets?|bangles?|anklets?"),
    ("earrings", r"earrings?|ear ?rings?"),
    ("hairclip", r"hair ?\w*|hairclips?|headband|hairband|tiara|brooch(es)?|comb"),
    ("ring", r"rings?"),
    ("purse", r"purses?|wallets?|coin ?case|glasses case|passport cover|card ?holder|make ?up bag|wash ?bag|cosmetic bag"),
    ("bag", r"(hand)?bags?|shoppers?|totes?|sack|backpack|rucksack|shopper|suitcases?"),
    ("umbrella", r"umbrellas?|parasols?|rain ?coat|poncho|rain hat"),
    ("cushion", r"cushions?|pillows?|quilts?|throws?|blankets?|bean ?bag"),
    ("apron", r"aprons?|oven gloves?|pinny"),
    ("towel", r"towels?|tea ?towels?|table ?cloths?|tablecloths?|cloths?|flannels?|runner"),
    ("baskets", r"baskets?|hamper|trug"),
    ("cakestand", r"stands?"),
    ("tray", r"trays?"),
    ("jug", r"jugs?|pitchers?|watering cans?|milk pan|creamer"),
    ("jar", r"jars?|canisters?|pots?|storage tins?|salt|pepper|cruet|shakers?|terrine|vases?|planters?"),
    ("bottle", r"bottles?|flasks?|decanters?|dispensers?|perfume"),
    ("tin", r"tins?|tinnies"),
    ("bowl", r"bowls?|dish(es)?|ashtrays?|ramekins?|moulds?|colander|sieve"),
    ("parcel", r"ironing board covers?"),
    ("plate", r"plates?|platters?|dinner set|chopping boards?|boards?"),
    ("notebook", r"note ?books?|sketch ?books?|note ?pads?|journals?|diary|memo|jotter|organi[sz]er|address book|recipe book|calendar|clip ?board"),
    ("pencils", r"pencils?|pens?|crayons?|chalks?|chalk sticks|erasers?|rubbers?|sharpeners?|paint set|rulers?|pencil case"),
    ("stickers", r"stickers?|tattoos?|transfers?|decals?|labels?|stamps?|gift tags?|tags?|wall art"),
    ("magnet", r"magnets?|magnetic"),
    ("card", r"cards?|postcards?|envelopes?|invites?|letter|stationery|writing set|notelets?|gift voucher"),
    ("book", r"books?|scrap ?book"),
    ("sign", r"signs?|plaques?|blackboards?|black ?boards?|letters?|poster|metal sign|chalkboard|memoboard|message|word|wall ?chart|print"),
    ("doll", r"dolls?|russian doll|matryoshka|babushka|fairy|fairies|angels?|dolly girl|gnomes?|soldiers?|cherubs?|buddha|santa|snowm[ae]n|figures?"),
    ("game", r"games?|playing cards|dominoe?s?|dominos|jigsaws?|puzzles?|skittles|skipping ropes?|ludo|snakes|solitaire|bingo|dice|balls?|marbles|spinning tops?|kites?|quoits|catch|toys?|yo-?yo|harmonica|trumpet|whistles?|recorder|maracas|castanets|blocks|spaceships?|rockets?|pinball|balloons?|windmills?"),
    ("kit", r"kits?|sewing|knitting|craft|buttons?|pin ?cushion|plasters?|tool ?set|screwdriver|tape measure|gardeners?|gloves|gardening|seeds?|pegs?"),
    ("napkins", r"doil(y|ies)"),
    ("drawers", r"drawers?|cabinets?|cupboards?|chests?|wardrobe|shelf|shelves|bookcase|desk|bedside|rack|crates?|trunk"),
    ("stool", r"stools?|chairs?|benches|bench|tables?|foot ?stool|seats?|deckchair"),
    ("box", r"popcorn holders?"),
    ("hook", r"hooks?|hangers?|coat ?rack|hat stand|door ?stops?|holder|bookends?|key ?rings?|key ?fob|keyring"),
    ("box", r"popcorn holders?|(tube|box) matches|matches|box(es)?|bins?|storage|money ?bank|piggy ?bank|case"),
    ("tree", r"(christmas |xmas )?trees?"),
    ("bauble", r"baubles?|christmas decorations?|decorations?|(jingle|christmas|sleigh|door|hanging) bells?|snowflakes?|icicle|chimes?|droplets?|easter eggs?|eggs?"),
    ("star", r"stars?"),
    ("heart", r"hearts?"),
    ("bird", r"birds?|bird ?house|doves?|hens?|chick(en|s)?|ducks?|owls?|robins?|peacocks?|cockerel|parrot|penguins?|butterfl(y|ies)"),
    ("animal", r"cats?|dogs?|rabbits?|bunn(y|ies)|elephants?|horses?|reindeer|deer|fox|bear|teddy|frogs?|zebra|giraffe|lion|monkey|mouse|mice|pig|dinosaurs?|dragons?|fish|sheep|lamb|squirrel|hedgehog|unicorn"),
    ("flower", r"flowers?|roses?|dais(y|ies)|tulips?|lavender|bouquet|sunflower|orchid|lil(y|ies)|poppies|blossom|branch|petals|leaf|leaves|ivy|berries|fern|plant"),
]
KINDS = [("basket" if k == "baskets" else k, re.compile(rf"\b(?:{r})\b")) for k, r in KINDS]
KIND_NAMES = sorted({k for k, _ in KINDS} | {"parcel"})

PATTERNS = [
    ("bigspots", r"retro ?spots?|retrospots?|big spots?|jumbo spot"),
    ("flag", r"union ?jack|union flag|jubilee|british flag|london"),
    ("strawberries", r"strawberr(y|ies)|cherr(y|ies)"),
    ("apples", r"apples?|pears?|fruit"),
    ("leopard", r"leopard|zebra|tiger|animal print|cow print"),
    ("skulls", r"skulls?|pirate|crossbones"),
    ("spaceboy", r"space ?boy|space|rockets?|robots?"),
    ("dolly", r"dolly girl|doll(y|ies)|russian|babushka|matryoshka"),
    ("circus", r"circus|carnival|harlequin|parade|tent"),
    ("woodland", r"woodland|forest|mushrooms?|toadstools?|owls?|fox|hedgehog|squirrel|christmas tree|reindeer"),
    ("spots", r"polka ?dots?|polkadots?|spot(s|ty|ted)?|dot(s|ty)?|dotcomgift"),
    ("stripes", r"strip(e|es|ey|ed|y)|deck ?chair|candy"),
    ("check", r"check(s|ed)?|gingham|tartan|patchwork|chequered|quilt(ed)?|scottie"),
    ("lace", r"lace|doil(y|ies)|crochet|filigree|fretwork|snowflakes?"),
    ("paisley", r"paisley|indian|kashmir|moroccan|suki|kas|folk\s?art|scandinavian|50's christmas"),
    ("birds", r"birds?|doves?|parrots?|peacocks?|swallows?|butterfl(y|ies)|hens?|cockerel|robin"),
    ("letters", r"alphabet|letters?|newspaper|script|parisienne|paris|love|home|word|calligraphy|botanical|playing card"),
    ("vintage", r"vintage|pantry|antique|retro|regency|bakelike|victorian|edwardian|classic|french|provencal|rustic|art deco"),
    ("flowers", r"flowers?|floral|roses?|dais(y|ies)|rosie|garden|blossom|poppy|poppies|tulips?|lavender|lily|leaf|leaves|ivy|english rose|toile|botanic"),
    ("hearts", r"hearts?|valentine|sweetheart"),
    ("stars", r"stars?|starry|constellation"),
]
PATTERNS = [(p, re.compile(rf"\b(?:{r})\b")) for p, r in PATTERNS]

COLOURS = {
    "red": r"red|scarlet|ruby|crimson|burgundy|raspberry|strawberry", "pink": r"pink|rose pink|fuschia|fuchsia|raspberry pink|pinky",
    "blue": r"blue|navy|denim|cobalt|sapphire", "green": r"green|olive|mint|sage|emerald|lime",
    "white": r"white|enamel|porcelain", "ivory": r"ivory|cream|pearl|natural|bone",
    "black": r"black|jet|blackboard|chalkboard", "silver": r"silver|zinc|chrome|steel|diamante|crystal",
    "gold": r"gold|brass|golden|copper", "yellow": r"yellow|lemon|sunflower",
    "orange": r"orange|amber|tangerine|terracotta", "purple": r"purple|lilac|mauve|lavender|violet|amethyst|plum",
    "turquoise": r"turquoise|turq|aqua|teal|duck egg|sky", "brown": r"brown|wood(en)?|chocolate|wicker|bamboo|oak",
    "grey": r"grey|gray|slate|charcoal", "clear": r"clear|glass",
}
COLOURS = {c: re.compile(rf"\b(?:{r})\b") for c, r in COLOURS.items()}
KEEP_CAPITALS = {"uk": "UK", "usb": "USB", "led": "LED", "i": "I", "christmas": "Christmas", "english": "English",
                 "french": "French", "london": "London", "paris": "Paris", "russian": "Russian", "santa": "Santa",
                 "easter": "Easter", "scandinavian": "Scandinavian", "indian": "Indian", "british": "British",
                 "victorian": "Victorian", "edwardian": "Edwardian", "moroccan": "Moroccan", "jack": "Jack", "union": "Union"}


def tidy(title):
    """"WHITE HANGING HEART T-LIGHT HOLDER" becomes "White hanging heart t-light holder"."""
    words = re.sub(r"\s+", " ", title.replace("\ufffd", "").strip(" .,*?")).lower()
    words = re.sub(r"\s*,\s*", ", ", words)
    words = re.sub(r"[a-z]+", lambda m: KEEP_CAPITALS.get(m[0], m[0]), words)
    return words[:1].upper() + words[1:]


def inside(title):
    """The same title in the middle of a sentence."""
    first = title.split(" ")[0]
    return title if first in KEEP_CAPITALS.values() else title[:1].lower() + title[1:]


def _first(rules, text, default):
    return next((name for name, rule in rules if rule.search(text)), default)


def read(title):
    text = re.sub(r"[^a-z0-9'&+\- ]", " ", title.lower())
    # "box of 12 candles" and "set of 6 spoons": the thing comes after "of".
    thing = re.sub(r"\b(set|pack|box|bag|card|pk|bundle)( of|/)? ?\d+\b|\bpack of (six|twelve)\b|\bset of\b", " ", text)
    thing = re.sub(r"\b(in|for|with|on) (a )?(\w+ )*?(box|tin|bag|gift box|case)$", " ", thing)
    kind = _first(KINDS, thing, None) or _first(KINDS, text, "parcel")
    where = sorted((m.start(), c) for c, rule in COLOURS.items() if (m := rule.search(text)))
    return {"kind": kind, "pattern": _first(PATTERNS, text, "plain"), "colours": [c for _, c in where[:2]]}
