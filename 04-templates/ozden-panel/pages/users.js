UsersPageDefaults = {
    color: T.page, // (it was "black": the light theme had a black page with black titles)
};

const UsersPage = function(params = {}) {

    // BOX: Page container
    let box = startPage(params, UsersPageDefaults, mainView);

    mainView.setKey(UsersPage.KEY);

    let newId = null;
    let selectedId = null;

    let titleDataList = [
        { name: "ID", dataTitle: "id", dataType: "integer", width: 100, sortable: 1 },
        { name: "NAME", dataTitle: "name", dataType: "string", width: 180, sortable: 1 },
        { name: "EMAIL", dataTitle: "email", dataType: "string", width: 290, sortable: 0 },
        { name: "", dataTitle: "active", dataType: "boolean", width: 80, sortable: 0 },
    ];

    let itemDataList = [
        { id: 1, name: "Bugra Ozden", desc: "Developer", email: "bugra.ozden@gmail.com", active: 1 },
        { id: 2, name: "Alper Kaya", desc: "Product Manager", email: "a.kaya@company.net", active: 1 },
        { id: 3, name: "Murat Demir", desc: "Backend Engineer", email: "mdemir@work.io", active: 0 },
        { id: 4, name: "Deniz Arslan", desc: "UI/UX Designer", email: "deniz_arslan@studio.com", active: 1 },
        { id: 5, name: "Nilüfer Çelik", desc: "Data Analyst", email: "n.celik@datahouse.org", active: 1 },
        { id: 6, name: "Frank Weber", desc: "DevOps Engineer", email: "frank.weber@infrateam.de", active: 0 },
        { id: 7, name: "Dany Moreau", desc: "Mobile Developer", email: "dmoreau@appworks.fr", active: 0 },
        { id: 8, name: "Duygu Şahin", desc: "QA Engineer", email: "duygu.sahin@testlab.com", active: 0 },
        { id: 9, name: "Filiz Yıldız", desc: "Scrum Master", email: "f.yildiz@agile.io", active: 1 },
        { id: 10, name: "Anka Polat", desc: "System Architect", email: "anka_polat@systems.net", active: 1 },
        { id: 11, name: "Ceren Aktaş", desc: "Frontend Developer", email: "ceren.aktas@webco.com", active: 1 },
        { id: 12, name: "Emre Güneş", desc: "Database Administrator", email: "e.gunes@dbworks.org", active: 0 },
        { id: 13, name: "Selin Koç", desc: "Business Analyst", email: "selin.koc@analytics.io", active: 1 },
        { id: 14, name: "Tarık Yılmaz", desc: "Cloud Engineer", email: "tarik.yilmaz@cloudbase.co", active: 1 },
        { id: 15, name: "Yasemin Doğan", desc: "Technical Writer", email: "y.dogan@docshub.net", active: 0 },
        { id: 16, name: "Kemal Aydın", desc: "Security Specialist", email: "kemal_aydin@securelab.com", active: 1 },
        { id: 17, name: "Pınar Erdoğan", desc: "HR Manager", email: "p.erdogan@people.io", active: 0 },
        { id: 18, name: "Baran Çetin", desc: "Full Stack Developer", email: "baran.cetin@devstack.net", active: 1 },
        { id: 19, name: "Zeynep Karaca", desc: "Marketing Specialist", email: "zkaraca@brandworks.com", active: 1 },
        { id: 20, name: "Hakan Bulut", desc: "Network Engineer", email: "h.bulut@netcore.org", active: 0 },
    ];

    box.destroy = function() {
        // WHY: the Edit User panel is in the right view: it stayed open on the next page and its Save crashed (box null)
        if (rightView.isShown(EditUser.KEY)) {
            rightView.hide();
            rightView.clean();
        }
        box.remove();
        box = null;
    };

    const findNextAvailableID = function () {

        if (itemDataList.length === 0) return 1;

        let maxId = 0;
        for (let i = 0; i < itemDataList.length; i++) {
            if (itemDataList[i].id > maxId) maxId = itemDataList[i].id;
        }

        return maxId + 1;

    };

    const updateCellView = function (itemCell, titleDataIndex, data) {

        // dataTitle: active
        if (titleDataIndex == 3) {

            if (data == 1) {
                itemCell.boxCheck.color = T.primary; //"#E7BB67";

            } else {
                itemCell.boxCheck.color = "white";
            }

            const _size = itemCell.height - 12;

            itemCell.boxCheck.width = _size;
            itemCell.boxCheck.height = _size;

        };

    };

    const createCellView = function (itemCell, titleDataIndex) {

        // CALL ONE TIME

        // dataTitle: active
        if (titleDataIndex == 3) {

            itemCell.label.visible = 0;

            itemCell.boxCustom = HGroup();

            const _size = itemCell.height - 12;

            itemCell.boxCheck = Box({
                width: _size,
                height: _size,
                border: 1,
                color: "white",
                round: 100,
            });
            that.elem.style.minHeight = "10px";
            that.elem.style.minWidth = "10px";

            endGroup();

        };

    };

    box.editUser = function(itemData) {

        EditUser({
            itemData: itemData,
            onSave: function(itemData) {
                if (!box) return;
                box.saveItem(itemData);
                rightView.hide();
                rightView.clean();

            },
            onDelete: function(itemData) {
                if (!box) return;
                box.deleteItem(itemData);
                rightView.hide();
                rightView.clean();

            },
        });

    };

    box.saveItem = function(itemData) {

        selectedId = itemData.id;

        const index = itemDataList.findIndex(function (item) {
            return item.id === selectedId;
        });

        if (index !== -1) {
            itemDataList[index].name = itemData.name;
            itemDataList[index].email = itemData.email;
            itemDataList[index].active = itemData.active || 0;
            smartTable1.setItemDataList(itemDataList);
        }

    };

    box.deleteItem = function(itemData) {

        selectedId = itemData.id;

        const index = itemDataList.findIndex(function (item) {
            return item.id === selectedId;
        });

        if (index !== -1) {
            itemDataList.splice(index, 1);
            smartTable1.setItemDataList(itemDataList);
            //lblStatus.text = "Deleted ID: " + selectedId;
            //clearForm();
        }

    };

    HGroup({
        align: "left center",
        height: 60,
        padding: [20, 0],
    });

        Label({
            text: "USERS TABLE",
            textColor: Ink(0.85),
        });

    endGroup();

    HGroup({
        align: "right center",
        height: 60,
        padding: [42, 0],
    });

        box.btnAddNew = Button({
            text: "ADD NEW",
            fontSize: 16,
            width: "auto",
            padding: [20, 0],
            color: T.primary, // T.primaryActive, // "#344f6c", "#583432", T.primaryActive
            minimal: 1,
            round: 100,
            height: 40,
            textColor: Ink(0.95),
            border: 1,
            borderColor: Ink(0.3),
        });
        UI.effectButton(that);
        that.on("click", function(self, event) {

            let itemData = { id: newId, name: "User " + newId, desc: "desc", email: "user" + newId + "a@test.com", active: 0 };
            itemDataList.push(itemData);
            newId++;
            smartTable1.setItemDataList(itemDataList);
            box.editUser(itemData);

        });

    endGroup();

    HGroup({
        align: "top left",
        padding: [20, 0, 20, 20],
        top: 60,
        height: "calc(100% - 60px)",
    });

        window.smartTable1 = SmartTable({
            fillTestData: 0,
            titleDataList: titleDataList,
            itemDataList: itemDataList,
            createCellView: createCellView,
            updateCellView: updateCellView,
            sortByTitleIndex: 0,
            sortDirection: "Z-A", // "A-Z" or "Z-A"
            invertColor: 0,
            ...Theme.smartTableParams("../../", {
                searchInputParams: { color: T.surfaceDeep, borderColor: Ink(0.12), borderBottomStyle: "1px solid " + Ink(0.12), fontSize: 15 },
                searchTitleMenuParams: { style: { menu: { color: T.tableFooter }, item: { fontSize: 14 } } },
                style: {
                    round: 6,
                    line1Color: T.tableRow1,
                    highlightItemCellColor: "#583432",
                    box: { color: T.tableRow1 },
                    boxBorder: { border: 2, borderColor: Ink(0.15) },
                    boxTitleLine: { color: T.primary },
                    boxTitleCell: { padding: [8, 0], borderRight: "1px solid " + Ink(0.08), borderBottom: "2px solid #FFFFFF44" },
                    lblTitleCell: { fontSize: 20, textColor: Ink(0.95) },
                    boxItemCell: { borderBottom: "1px solid " + Ink(0.08), borderRight: "1px solid " + Ink(0.04), padding: [8, 0] },
                    lblItemCell: { fontSize: 20 },
                    boxInfoLine: { color: T.tableFooter },
                    lblBoxInfoLine: { fontSize: 14, textColor: Ink(0.6) },
                    lblNoDataFound: { color: "#707070", textColor: Black(0.8), fontSize: 14, borderColor: Ink(0.2) },
                    btnScrollCenter: { color: "#2C2C2C" },
                },
            }),
        });
        smartTable1.onSelect = function (self, itemData) {
            box.editUser(itemData);
        };

    endGroup();

    newId = findNextAvailableID();
    
    return box.endPage();

};

UsersPage.KEY = "Users";