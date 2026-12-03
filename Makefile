### MomCravings – Angular frontend (mock backend). Layout mirrors UnifiedDashboard. ###
# Optional: picks up the product build config when built inside the prod-src tree.
-include ../../../.cav.build

FRONTEND      = momcravings_frontend
DATACOPYPATH  = $(FRONTEND)/dist/momcravings_frontend/browser
BASE_HREF    ?= /MomCravings/
CUR_EXPORT_DIR = $(if $(__web_dir),$(__web_dir)/export,./export)
EXPORT_WEB    = $(CUR_EXPORT_DIR)/gui/MomCravings

.PHONY: all dev install build build-dev release start clean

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

# Local development server on http://localhost:4300
start:
	cd $(FRONTEND); npx ng serve

clean:
	rm -rf $(FRONTEND)/dist $(FRONTEND)/.angular ./export
