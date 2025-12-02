const fs = require('fs');
const path = require('path');
const readline = require('readline');
const db = require('./db');
require('./events/logger'); // Initialize event logger

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
function createBackup(records) {
    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir);
    }
    const timestamp = new Date().toISOString().replace(/[:]/g, '-'); // safe for filenames
    const backupFile = path.join(backupDir, `backup_${timestamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(records, null, 2));
    console.log(`🗄️ Backup created: ${backupFile}`);
}
function menu() {
  console.log(`
===== NodeVault =====
1. Add Record
2. List Records
3. Update Record
4. Search Records
5. Sort Records
6. Export Data 
7. Delete Record
8. Exit
9: View Vault Statistics
=====================
  `);

  rl.question('Choose option: ', ans => {
    switch (ans.trim()) {
      case '1':
        rl.question('Enter name: ', name => {
          rl.question('Enter value: ', value => {
            db.addRecord({ name,value });
            console.log('✅ Record added successfully!');
            menu();
          });
        });
        break;

      case '2':
        const records = db.listRecords();
        if (records.length === 0) console.log('No records found.');
        else records.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`));
        menu();
        break;

      case '3':
        rl.question('Enter record ID to update: ', id => {
          rl.question('New name: ', name => {
            rl.question('New value: ', value => {
              const updated = db.updateRecord(Number(id), name, value);
              console.log(updated ? '✅ Record updated!' : '❌ Record not found.');
              menu();
            });
          });
        });
        break;
      case '4': // Search Records
    rl.question('Enter search keyword (Name or ID): ', keywordInput => {
        const keyword = keywordInput.toLowerCase();
        const records = db.listRecords(); // get current records
        const matches = records.filter(r =>
            r.name.toLowerCase().includes(keyword) || r.id.toString() === keyword
        );

        if (matches.length > 0) {
            console.log(`Found ${matches.length} matching records:`);
            matches.forEach(r => {
                console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`);
            });
        } else {
            console.log("No records found.");
        }

        menu(); // show menu again
    });
    break;
      case '5': // Sort Records
    rl.question('Sort by field (Name/Created): ', fieldInput => {
        const field = fieldInput.toLowerCase();
        rl.question('Order (Ascending/Descending): ', orderInput => {
            const order = orderInput.toLowerCase();
            const records = db.listRecords();

            let sorted = [...records];
            if (field === 'name') {
                sorted.sort((a, b) => a.name.localeCompare(b.name));
            } else if (field === 'created') {
                sorted.sort((a, b) => new Date(a.created) - new Date(b.created));
            } else {
                console.log('Invalid field.');
                return menu();
            }

            if (order === 'descending') sorted.reverse();

            console.log('Sorted Records:');
            sorted.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Created: ${r.created}`));

            menu(); // back to menu
        });
    });
    break;
      case '6': // Export Data
    const recordsToExport = db.listRecords();
    if (recordsToExport.length === 0) {
        console.log("No records to export.");
        return menu();
    }

    const fs = require('fs');
    const fileName = 'export.txt';
    const now = new Date().toISOString();

    let content = `===== Vault Export =====
Date/Time: ${now}
Total Records: ${recordsToExport.length}
File: ${fileName}
=========================\n\n`;

    recordsToExport.forEach(r => {
        content += `ID: ${r.id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.created}\n`;
    });

    fs.writeFileSync(fileName, content);
    console.log(`✅ Data exported successfully to ${fileName}`);
    menu();
    break;

      case '7':
        rl.question('Enter record ID to delete: ', id => {
          const deleted = db.deleteRecord(Number(id));
          console.log(deleted ? '🗑️ Record deleted!' : '❌ Record not found.');
          if (deleted) createBackup(db.listRecords()); // backup after delete
          menu();
        });
        break;

      case '8':
        console.log('👋 Exiting NodeVault...');
        rl.close();
        break;
      case '9': // View Vault Statistics
    const records = db.listRecords();
    if (records.length === 0) {
        console.log('No records in vault.');
        return menu();
    }

    const totalRecords = records.length;

    // Last modified datetime
    const lastModified = records
        .map(r => new Date(r.updated || r.created))
        .sort((a, b) => b - a)[0];

    // Longest name
    const longestNameRecord = records.reduce((max, r) => r.name.length > max.name.length ? r : max, records[0]);

    // Earliest and latest creation dates
    const sortedByCreated = records.map(r => new Date(r.created)).sort((a, b) => a - b);
    const earliest = sortedByCreated[0];
    const latest = sortedByCreated[sortedByCreated.length - 1];

    console.log('\nVault Statistics:\n--------------------------');
    console.log(`Total Records: ${totalRecords}`);
    console.log(`Last Modified: ${lastModified.toISOString()}`);
    console.log(`Longest Name: ${longestNameRecord.name} (${longestNameRecord.name.length} characters)`);
    console.log(`Earliest Record: ${earliest.toISOString().split('T')[0]}`);
    console.log(`Latest Record: ${latest.toISOString().split('T')[0]}`);

    menu();
    break;

      default:
        console.log('Invalid option.');
        menu();
    }
  });
}

menu();
