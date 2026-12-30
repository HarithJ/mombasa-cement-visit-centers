# County data for the Education page

These scripts made `public/assets/education-data.json` and `config/education-map.json`.
Run them in a folder that holds the downloaded sources (listed at the bottom of the page), finishing with:

    python -I build.py <downloads folder> <galana-3d folder>

`picks.py` chooses the crops each county page suggests; `build.py` runs it last.

Then run `python cash.py ../../public/assets/education-data.json`: it adds tea, coffee, sugarcane, nuts, oil crops,
wheat, rice and others from the report's other county tables, and checks each against its printed total.

Update once a year, when KNBS publishes a new National Agriculture Production Report.
Farm costs and prices live in `CROPS` and `BAG` in `public/assets/education-new.js`.
