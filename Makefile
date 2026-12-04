### MomCravings – Angular frontend (mock backend). Layout mirrors UnifiedDashboard. ###
# Optional: picks up the product build config when built inside the prod-src tree.
-include ../../../.cav.build

FRONTEND      = momcravings_frontend
# SSR build output: browser/ (static assets) + server/ (Node.js renderer). Both are released.
DATACOPYPATH  = $(FRONTEND)/dist/momcravings_frontend
BASE_HREF    ?= /MomCravings/
CUR_EXPORT_DIR = $(if $(__web_dir),$(__web_dir)/export,./export)
EXPORT_WEB    = $(CUR_EXPORT_DIR)/gui/MomCravings

.PHONY: all dev install build build-dev release start serve clean

all: build release
dev: build-dev release

install:
	cd $(FRONTEND); npm install

build: install
	@echo "Using Node version " `node -v`
	cd $(FRONTEND); npx ng build --configuration=production --base-href=$(BASE_HREF)

build-dev: install
	cd $(FRONTEND); npx ng build --configuration=development --base-href=$(BASE_HREF)

release:
	rm -rf $(EXPORT_WEB)
	mkdir -p $(EXPORT_WEB)
	cp -r $(DATACOPYPATH)/* $(EXPORT_WEB)

# Local development server (with SSR) on http://localhost:4300
start:
	cd $(FRONTEND); npx ng serve

# Run the released SSR server. Production needs NG_ALLOWED_HOSTS (and ideally SITE_URL), e.g.
#   NG_ALLOWED_HOSTS=momcravings.in SITE_URL=https://momcravings.in/MomCravings/ make serve
serve:
	node $(EXPORT_WEB)/server/server.mjs

clean:
	rm -rf $(FRONTEND)/dist $(FRONTEND)/.angular ./export
