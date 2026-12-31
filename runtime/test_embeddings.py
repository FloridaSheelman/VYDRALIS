import pytest
from fastapi import HTTPException

from embeddings import parse_embedding_response


def test_embedding_response_is_ordered_by_index():
    result = parse_embedding_response(
        {"data": [
            {"index": 1, "embedding": [3, 4]},
            {"index": 0, "embedding": [1, 2]},
        ]},
        2,
    )
    assert result == [[1.0, 2.0], [3.0, 4.0]]


@pytest.mark.parametrize("body,count", [
    ({}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}]}, 2),
    ({"data": [{"index": 2, "embedding": [1.0]}]}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}, {"index": 0, "embedding": [2.0]}]}, 2),
    ({"data": [{"index": 0, "embedding": [float("nan")]}]}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}, {"index": 1, "embedding": [1.0, 2.0]}]}, 2),
])
def test_embedding_response_rejects_invalid_vectors(body, count):
    with pytest.raises(HTTPException) as error:
        parse_embedding_response(body, count)
    assert error.value.status_code == 502
