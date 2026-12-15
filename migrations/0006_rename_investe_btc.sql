UPDATE pages SET title=REPLACE(title, 'InvestBTC', 'InvesteBTC'), content=REPLACE(content, 'InvestBTC', 'InvesteBTC');
UPDATE posts SET author=REPLACE(author, 'InvestBTC', 'InvesteBTC') WHERE author LIKE '%InvestBTC%';
