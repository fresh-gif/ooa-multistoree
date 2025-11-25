const db = require('./db');
const fs = require('fs');
const path = require('path');

const initDatabase = () => {
    return new Promise((resolve, reject) => {
        console.log('Initializing database...');
        
        // Read and execute schema
        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        const statements = schema.split(';').filter(stmt => stmt.trim());
        
        let currentIndex = 0;
        
        const executeNextStatement = () => {
            if (currentIndex >= statements.length) {
                // All schema statements executed, now run seeds
                console.log('Schema created successfully, now inserting sample data...');
                executeSeeds().then(resolve).catch(reject);
                return;
            }
            
            const statement = statements[currentIndex];
            if (statement.trim()) {
                db.run(statement, (err) => {
                    if (err) {
                        console.error('Error executing schema statement:', err);
                        console.error('Statement:', statement);
                        reject(err);
                    } else {
                        currentIndex++;
                        executeNextStatement();
                    }
                });
            } else {
                currentIndex++;
                executeNextStatement();
            }
        };
        
        const executeSeeds = () => {
            return new Promise((resolveSeeds, rejectSeeds) => {
                const seeds = fs.readFileSync(path.join(__dirname, 'seeds.sql'), 'utf8');
                const seedStatements = seeds.split(';').filter(stmt => stmt.trim());
                
                let seedIndex = 0;
                
                const executeNextSeed = () => {
                    if (seedIndex >= seedStatements.length) {
                        console.log('Sample data inserted successfully');
                        resolveSeeds();
                        return;
                    }
                    
                    const seedStatement = seedStatements[seedIndex];
                    if (seedStatement.trim()) {
                        db.run(seedStatement, (err) => {
                            if (err) {
                                console.error('Error executing seed statement:', err);
                                console.error('Statement:', seedStatement);
                                rejectSeeds(err);
                            } else {
                                seedIndex++;
                                executeNextSeed();
                            }
                        });
                    } else {
                        seedIndex++;
                        executeNextSeed();
                    }
                };
                
                executeNextSeed();
            });
        };
        
        executeNextStatement();
    });
};

// Only run if called directly
if (require.main === module) {
    initDatabase()
        .then(() => {
            console.log('Database setup complete!');
            process.exit(0);
        })
        .catch(err => {
            console.error('Database setup failed:', err);
            process.exit(1);
        });
}

module.exports = initDatabase;