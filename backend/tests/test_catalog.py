"""What a person would say about 45 titles from the real shop."""
import json
import re
from pathlib import Path

import pytest

from pasand import catalog, data

ROOT = Path(__file__).resolve().parents[2]
SEEN = """
WHITE DOVE HONEYCOMB PAPER GARLAND | garland birds white
TRAVEL CARD WALLET FLOWER MEADOW | purse flowers
IVORY KITCHEN SCALES | scales plain ivory
PINK HEART DOTS HOT WATER BOTTLE | hotwater spots pink
FUNKY FLOWER PICNIC BAG FOR 4 | bag flowers
RED RETROSPOT CHILDRENS UMBRELLA | umbrella bigspots red
STRAWBERRY SHOPPER BAG | bag strawberries red
SMALL HANGING GLASS+ZINC LANTERN | lantern plain clear silver
BLUE BUTTERFLY ON SPRING | bird birds blue
ROSES REGENCY TEACUP AND SAUCER | teacup vintage
VINTAGE CHRISTMAS BUNTING | bunting vintage
GREEN POLKADOT BOWL | bowl spots green
PACK OF 60 SPACEBOY CAKE CASES | cakecases spaceboy
SET OF 3 WOODEN HEART DECORATIONS | bauble hearts brown
5 STRAND GLASS NECKLACE BLACK | necklace plain clear black
WHITE TRAVEL ALARM CLOCK | clock plain white
FAIRY CAKES TILE COASTER | coaster plain
T-LIGHT HOLDER WHITE LACE | tlight lace white
PACK/12 BLUE REINDEER CARD | card woodland blue
BLACK GRAND BAROQUE PHOTO FRAME | frame plain black
WHITE BAMBOO RIBS LAMPSHADE | lights plain white brown
PINK UNION JACK  PASSPORT COVER | purse flag pink
DOORMAT RESPECTABLE HOUSE | doormat plain
LAVENDER INCENSE IN TIN | incense flowers purple
SILVER DROP EARRINGS WITH FLOWER | earrings flowers silver
AIRLINE LOUNGE,METAL SIGN | sign plain
DRAWER KNOB CERAMIC IVORY | knob plain ivory
BLUE PAISLEY NOTEBOOK | notebook paisley blue
RED SPOTTY EGG CUP | eggcup spots red
3 TIER CAKE TIN RED AND CREAM | tin plain red ivory
ENGLISH ROSE MUG IN GIFT BOX | mug flowers
ROUND PINK HEART MIRROR | mirror hearts pink
RED RETRO KITCHEN WALL CLOCK | clock vintage red
CAROUSEL DES CHILD'S APRON | apron plain
BLUE TILED TRAY | tray plain blue
LUNCH BAG RED VINTAGE DOILY | lunchbag lace red
3D SHEET OF DOG STICKERS | stickers plain
PINK AND WHITE CHRISTMAS TREE 180CM | tree woodland pink white
PINK RIVIERA HANDBAG | bag plain pink
FLOWERS HANDBAG blue and orange | bag flowers blue orange
LETTER "I" BLING KEY RING | hook letters
RED REINDEER STRING OF 20 LIGHTS | lights woodland red
MINI JIGSAW DOLLY GIRL | game dolly
SET 12 VINTAGE DOILY CHALK | pencils lace
SET 12 COLOURING PENCILS DOILY | pencils lace
"""


@pytest.mark.parametrize("line", SEEN.strip().splitlines(), ids=lambda x: x.split(" |")[0])
def test_a_person_would_agree(line):
    title, answer = line.split(" | ")
    kind, pattern, *colours = answer.split()
    assert catalog.read(title) == {"kind": kind, "pattern": pattern, "colours": colours}


def test_the_titles_are_real():
    titles = {t for _, t, _ in json.loads((data.FOLDER / "shop.json").read_text())["items"]}
    assert not {x.split(" | ")[0] for x in SEEN.strip().splitlines()} - titles


def test_every_word_is_in_the_contract():
    words = set(re.findall(r"\w+", (ROOT / "docs/API.md").read_text()))
    assert not {*catalog.KIND_NAMES, *catalog.COLOURS, *(p for p, _ in catalog.PATTERNS)} - words


@pytest.mark.parametrize("raw, tidy, inside", [
    ("WHITE HANGING HEART T-LIGHT HOLDER", "White hanging heart t-light holder", "white hanging heart t-light holder"),
    (" UNION JACK  MUG .", "Union Jack mug", "Union Jack mug"),
    ("AIRLINE LOUNGE,METAL SIGN", "Airline lounge, metal sign", "airline lounge, metal sign"),
    ("लाल मग 😀", "लाल मग 😀", "लाल मग 😀"), (" ?", "", "")])
def test_tidy(raw, tidy, inside):
    assert catalog.tidy(raw) == tidy and catalog.inside(tidy) == inside
