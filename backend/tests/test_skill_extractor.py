from app.services.skill_extractor import extract_skills


def test_case_insensitive_matching():
    assert "Python" in extract_skills("I know PYTHON and python and Python")


def test_aliases_resolve_to_canonical():
    assert "JavaScript" in extract_skills("I use JS daily")
    assert "PostgreSQL" in extract_skills("I use Postgres for storage")
    assert "Machine Learning" in extract_skills("I studied ML in college")


def test_duplicate_removal():
    skills = extract_skills("Python python PYTHON Python")
    assert skills.count("Python") == 1


def test_word_boundaries_java_vs_javascript():
    only_javascript = extract_skills("I build apps with JavaScript")
    assert "JavaScript" in only_javascript
    assert "Java" not in only_javascript  # "Java" must not match inside "JavaScript"

    only_java = extract_skills("I build backends with Java")
    assert "Java" in only_java
    assert "JavaScript" not in only_java


def test_cpp_handling():
    assert "C++" in extract_skills("Systems programming in C++ for 3 years")


def test_reactjs_normalization():
    skills = extract_skills("Frontend built with React.js and Reactjs")
    assert "React" in skills
    assert skills.count("React") == 1


def test_postgres_normalization():
    assert extract_skills("Postgres")[0] == "PostgreSQL"
    assert extract_skills("PostgreSQL")[0] == "PostgreSQL"


def test_no_false_positive_substring_match():
    # "JS" inside "JSmith" should not count as a JavaScript mention.
    assert "JavaScript" not in extract_skills("JSmithson reviewed the code")


def test_empty_text_returns_empty_list():
    assert extract_skills("") == []
    assert extract_skills(None) == []
