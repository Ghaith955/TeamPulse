// Today's date as YYYY-MM-DD in the server's local timezone. (toISOString() would use UTC,
// which puts a check-in made just after local midnight on the previous day.)
module.exports = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
