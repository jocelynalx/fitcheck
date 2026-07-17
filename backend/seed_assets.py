<<<<<<< Updated upstream
=======
"""One-off admin script: pre-generate the shared mannequins + starter capsules.

The request-serving app NEVER generates these — it only reads them. This script
generates them once and writes them to the shared `mannequins` /
`starter_garments` tables + buckets using the Supabase service-role key (which
bypasses RLS). It is idempotent: anything already present is skipped, so it is
safe to re-run (e.g. to fill in a combo that failed).

Setup: put SUPABASE_SERVICE_ROLE_KEY (Supabase dashboard → Settings → API) and
the OpenAI key in backend/.env, then run with the venv:

    ./venv/bin/python seed_assets.py                      # everything missing
    ./venv/bin/python seed_assets.py --only mannequins
    ./venv/bin/python seed_assets.py --only starters --aesthetic minimalist

Scope: 3 mannequins (female/male/neutral) + 6 aesthetics × 3 styles = 18
five-piece capsules (~93 image generations on a full cold run).
"""

>>>>>>> Stashed changes
import argparse
import asyncio

import body_model as bm
import starter
import supabase_auth as sb
from config import settings

MANNEQUIN_GENDERS = ["female", "male", "neutral"]


def _token() -> str:
    if not settings.supabase_service_role_key:
        raise SystemExit(
            "Set SUPABASE_SERVICE_ROLE_KEY in backend/.env first "
<<<<<<< Updated upstream
=======
            "(Supabase dashboard → Settings → API → service_role key)."
>>>>>>> Stashed changes
        )
    if not settings.openai_api_key:
        raise SystemExit("Set the OpenAI API key in backend/.env first.")
    return settings.supabase_service_role_key


async def seed_mannequins(token: str) -> None:
    print("Mannequins:")
    for gender in MANNEQUIN_GENDERS:
        existing = await sb.get_mannequin(token, gender)
        if existing and existing.get("image_url"):
            print(f"  [{gender}] ✓ already seeded")
            continue
        print(f"  [{gender}] … generating")
        png = await bm._generate_mannequin(gender)
        url = await sb.upload_image(token, "mannequins", png, "image/png", folder=gender)
        await sb.create_mannequin(token, {"gender": gender, "image_url": url})
        print(f"  [{gender}] ✓ saved")


async def seed_starters(token: str, only_aesthetic: str | None) -> None:
    print("Starter capsules:")
    aesthetics = (
        [only_aesthetic] if only_aesthetic else list(starter._CAPSULES.keys())
    )
    for aesthetic in aesthetics:
        if aesthetic not in starter._CAPSULES:
            print(f"  unknown aesthetic '{aesthetic}', skipping")
            continue
        specs = starter.build_specs(aesthetic)
        for style in starter._GENDER_STYLES:
            key = starter.preference_key(aesthetic, style)
            if await sb.list_starter_garments(token, key):
                print(f"  [{key}] ✓ already seeded")
                continue
            print(f"  [{key}] … generating {len(specs)} pieces")
            await starter.ensure_capsule(token, key, specs, starter.gender_word(style))
            print(f"  [{key}] ✓ saved")


async def main() -> None:
    parser = argparse.ArgumentParser(description="Seed shared FitCheck assets.")
    parser.add_argument("--only", choices=["mannequins", "starters"])
    parser.add_argument("--aesthetic", help="Seed just one aesthetic's capsules.")
    args = parser.parse_args()

    token = _token()
    if args.only != "starters":
        await seed_mannequins(token)
    if args.only != "mannequins":
        await seed_starters(token, args.aesthetic)
    print("Done.")


if __name__ == "__main__":
    asyncio.run(main())
