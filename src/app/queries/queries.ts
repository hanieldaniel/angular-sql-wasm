export const getQuotes = `
        SELECT text, author
        FROM quotes
        ORDER BY RANDOM()
        LIMIT 1;`